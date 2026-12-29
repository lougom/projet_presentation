// Préférences déclarées par le villageois (issue #18). Valeurs du contrat, section 6.
import { ApiError } from './products'

const apiUrl = import.meta.env.VITE_API_URL ?? ''

export type Preferences = {
  diets: string[]
  allergens: string[]
  favoriteCategories: string[]
  suggestionCount: 3 | 5
  display: Display
}

// Réglages d'affichage (issues #18 et #28) : restent sur le site, jamais envoyés à la reco
// textSize : taille du texte en % (« je vois mal ») ; largeText reste vrai dès qu'elle dépasse 100 %
export type TextSize = 100 | 125 | 150 | 200
export type Display = { largeText: boolean; largeTargets: boolean; highContrast: boolean; reducedMotion: boolean; textSize: TextSize }
export type DisplaySettings = { display: Display; suggestionCount: 3 | 5 }

export const NO_DISPLAY_NEEDS: Display = { largeText: false, largeTargets: false, highContrast: false, reducedMotion: false, textSize: 100 }
export const TEXT_SIZES: TextSize[] = [100, 125, 150, 200]

export type SavedPreferences = Preferences & { onboardingDone: boolean; sentToReco: boolean }

export function savePreferences(preferences: Preferences): Promise<SavedPreferences> {
  return put('/api/me/preferences', preferences)
}

// Panneau « Affichage » (issue #28) : seulement l'affichage, sans toucher aux régimes ni au premier passage
export function saveDisplay(settings: DisplaySettings): Promise<DisplaySettings & { sentToReco: boolean }> {
  return put('/api/me/preferences/display', settings)
}

async function put<T>(path: string, data: unknown): Promise<T> {
  const response = await fetch(`${apiUrl}${path}`, {
    method: 'PUT',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  const body = await response.json().catch(() => null)
  if (!response.ok) {
    throw new ApiError(response.status, body?.error?.message ?? `Le serveur a répondu avec l'erreur ${response.status}.`, body?.error?.code)
  }
  return body
}
