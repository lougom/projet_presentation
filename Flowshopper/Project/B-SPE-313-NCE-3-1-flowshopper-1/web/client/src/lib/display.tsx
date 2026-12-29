// Réglages d'affichage (issue #28) : posés sur <html>, donc valables sur toutes les pages, paiement compris.
// Villageois connecté : ses réglages enregistrés dans son compte. Visiteur : gardés dans ce navigateur.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { type Display, type DisplaySettings, NO_DISPLAY_NEEDS } from '../api/preferences'
import { useAuth } from './auth'
import { displayOf } from './preferences'
import { track } from './tracker'

type DisplayContextValue = {
  settings: DisplaySettings
  // Nombre de produits par liste de suggestions : 3 avec « moins de suggestions », sinon 4
  suggestionCount: number
  signedIn: boolean
  save: (next: DisplaySettings) => Promise<void>
  // Aperçu pendant qu'un formulaire de préférences est rempli ; null pour revenir aux réglages enregistrés
  preview: (display: Display | null) => void
}

const STORAGE_KEY = 'flowshopper.affichage'
const DEFAULT_COUNT = 4

function readLocal(): DisplaySettings {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
    return { display: displayOf(saved?.display), suggestionCount: saved?.suggestionCount === 3 ? 3 : 5 }
  } catch {
    return { display: NO_DISPLAY_NEEDS, suggestionCount: 5 }
  }
}

// Attributs lus par index.css (la taille du texte à part : data-texte="125", "150" ou "200")
const ATTRIBUTES: Record<'highContrast' | 'reducedMotion' | 'largeTargets', [string, string]> = {
  highContrast: ['contraste', 'fort'],
  reducedMotion: ['mouvement', 'reduit'],
  largeTargets: ['cibles', 'grandes'],
}

const DisplayContext = createContext<DisplayContextValue | null>(null)

export function DisplayProvider({ children }: { children: ReactNode }) {
  const { state, updateDisplay } = useAuth()
  const villager = state.status === 'signedIn' && state.me.kind === 'villager' ? state.me.villager : null
  const [local, setLocal] = useState(readLocal)
  const [pending, setPending] = useState<DisplaySettings | null>(null)
  const [previewed, setPreviewed] = useState<Display | null>(null)

  const prefs = villager?.displayPrefs
  const saved: DisplaySettings = useMemo(
    () => (prefs ? { display: displayOf(prefs), suggestionCount: prefs.suggestionCount === 3 ? 3 : 5 } : local),
    [prefs, local],
  )
  const settings = pending ?? saved
  // Le contrat garde 3 ou 5 (profil envoyé à la reco) ; la boutique en affiche 3, ou 4 pour une ligne pleine
  const suggestionCount = settings.suggestionCount === 3 ? 3 : DEFAULT_COUNT

  const shown = previewed ?? settings.display
  useEffect(() => {
    const root = document.documentElement
    for (const [key, [name, value]] of Object.entries(ATTRIBUTES)) {
      if (shown[key as keyof typeof ATTRIBUTES]) root.setAttribute(`data-${name}`, value)
      else root.removeAttribute(`data-${name}`)
    }
    if (shown.textSize > 100) root.setAttribute('data-texte', String(shown.textSize))
    else root.removeAttribute('data-texte')
  }, [shown])

  const save = useCallback(
    async (next: DisplaySettings) => {
      // Appliqué tout de suite ; enregistré ensuite
      setPending(next)
      const before = pending ?? saved
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      } catch {
        // Stockage refusé (navigation privée) : le réglage vaut pour cette visite
      }
      setLocal(next)
      try {
        if (villager) await updateDisplay(next)
      } finally {
        setPending(null)
      }
      if (next.suggestionCount !== before.suggestionCount) track('feature_used', { name: 'suggestion_count' })
      else track('feature_used', { name: 'display_settings' })
    },
    [pending, saved, villager, updateDisplay],
  )

  const value = useMemo<DisplayContextValue>(
    () => ({ settings, suggestionCount, signedIn: villager !== null, save, preview: setPreviewed }),
    [settings, suggestionCount, villager, save],
  )
  return <DisplayContext.Provider value={value}>{children}</DisplayContext.Provider>
}

export function useDisplay() {
  const context = useContext(DisplayContext)
  if (!context) throw new Error('useDisplay doit être utilisé dans <DisplayProvider>')
  return context
}
