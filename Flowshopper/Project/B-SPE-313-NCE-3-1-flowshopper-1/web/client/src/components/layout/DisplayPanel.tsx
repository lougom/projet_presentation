// Panneau « Affichage » (#28) : texte plus grand, contraste renforcé, moins d'animations, boutons plus grands.
import { useEffect, useId, useRef, useState } from 'react'
import { useDisplay } from '../../lib/display'
import { DisplayOptions, optionClass } from '../preferences/PreferenceFields'
import { Alert } from '../ui/Alert'
import { Button } from '../ui/Button'

// Panneau « Affichage » de l'en-tête (issue #28) : chaque choix s'applique tout de suite, sur toutes les pages.
// Fenêtre native <dialog> : le focus y reste ; Échap, « Fermer » ou un clic à côté la ferment,
// et le focus revient sur le bouton « Affichage ».
export function DisplayPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const { settings, signedIn, save } = useDisplay()
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const element = dialog.current
    if (!element) return
    if (open && !element.open) element.showModal()
    if (!open && element.open) element.close()
  }, [open])

  async function change(next: typeof settings) {
    setError(null)
    try {
      await save(next)
    } catch {
      setError("Votre choix s'applique sur cet appareil, mais n'a pas pu être enregistré dans votre compte.")
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onClose={onClose}
      // Un clic sur le fond assombri touche le <dialog> lui-même, jamais son contenu
      onClick={(event) => event.target === event.currentTarget && dialog.current?.close()}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[min(34rem,calc(100%-2rem))] overflow-y-auto rounded-card border-0 bg-papier p-0 text-cacao-900 shadow-plat backdrop:bg-cacao-900/60"
    >
      <div className="p-6">
        <h2 id={titleId} className="m-0 text-3xl font-bold">
          Affichage
        </h2>
        <p className="mt-2 mb-5 text-cacao-500">Chaque choix s'applique tout de suite, sur toutes les pages.</p>

        <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
          <legend className="sr-only">Qu'est-ce qui vous aiderait ?</legend>
          <DisplayOptions display={settings.display} onChange={(display) => void change({ ...settings, display })} />
          <label className={optionClass}>
            <input
              type="checkbox"
              checked={settings.suggestionCount === 3}
              onChange={(e) => void change({ ...settings, suggestionCount: e.target.checked ? 3 : 5 })}
              className="mt-0.5 size-5.5 cursor-pointer focus-visible:outline-none"
            />
            <span>
              <span className="font-bold">Trop d'informations</span>{' '}
              <span className="text-cacao-500">: moins de suggestions, 3 à la fois</span>
            </span>
          </label>
        </fieldset>

        <div aria-live="polite" className="mt-4">
          {error && <Alert tone="warning" title={error} />}
        </div>
        <p className="mt-0 mb-5 text-[1rem] text-cacao-500">
          {signedIn ? 'Enregistré dans votre compte.' : 'Gardé sur cet appareil. Connectez-vous pour le retrouver partout.'}
        </p>
        <Button onClick={() => dialog.current?.close()}>Fermer</Button>
      </div>
    </dialog>
  )
}
