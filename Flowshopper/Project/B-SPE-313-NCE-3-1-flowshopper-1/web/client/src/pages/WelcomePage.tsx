// Premier passage (issue #18) : le villageois dit ce qu'il mange, ce qu'il aime et ce qui l'aide.
// Trois étapes courtes, tout est facultatif, rien n'est deviné à sa place.
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import type { Preferences } from '../api/preferences'
import { CategoryFields, FoodFields, NeedsFields } from '../components/preferences/PreferenceFields'
import { Alert } from '../components/ui/Alert'
import { Button } from '../components/ui/Button'
import { safeNext, useAuth, useVillager } from '../lib/auth'
import { preferencesOf } from '../lib/preferences'
import { track } from '../lib/tracker'

const STEPS = ['Ce que vous mangez', 'Vos rayons préférés', 'Ce qui vous aide'] as const

export function WelcomePage() {
  const villager = useVillager()
  const { updatePreferences } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [step, setStep] = useState(0)
  const [prefs, setPrefs] = useState<Preferences | null>(() => (villager ? preferencesOf(villager) : null))
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const firstRender = useRef(true)

  useEffect(() => {
    document.title = `${STEPS[step]} · Bienvenue · Flowshopper`
    // Changement d'étape : le focus va sur le titre, le lecteur d'écran annonce la nouvelle question
    if (firstRender.current) firstRender.current = false
    else titleRef.current?.focus()
  }, [step])

  if (!villager || !prefs) return null // RequireVillager s'en occupe

  async function finish(values: Preferences) {
    setSaving(true)
    setError(null)
    try {
      await updatePreferences(values)
      track('feature_used', { name: 'preferences_edit' })
      navigate(safeNext(params.get('suite'), '/catalogue'))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue')
      setSaving(false)
    }
  }

  function next(event?: FormEvent) {
    event?.preventDefault()
    if (step < STEPS.length - 1) setStep(step + 1)
    else void finish(prefs!)
  }

  const last = step === STEPS.length - 1

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <div>
        {/* Première visite : un vrai « bienvenue », distinct du « bon retour » des connexions suivantes */}
        {step === 0 && (
          <p className="m-0 mb-3 font-display text-3xl font-bold text-terracotta-500">Bienvenue sur l'île, {villager.displayName ?? villager.id} !</p>
        )}
        <p className="m-0 font-bold text-cacao-500">
          Étape {step + 1} sur {STEPS.length}
        </p>
        <h1 ref={titleRef} tabIndex={-1} className="m-0 text-4xl font-bold focus:outline-none">
          {STEPS[step]}
        </h1>
        {step === 0 && villager.source === 'signup' && (
          // Pas de mot de passe : l'identifiant est la seule façon de se reconnecter, il doit sauter aux yeux
          <Alert tone="success" title={`Votre identifiant de villageois : ${villager.id}`}>
            Notez-le : c'est lui qui vous permet de vous reconnecter. Il reste affiché dans votre profil.
          </Alert>
        )}
        {step === 0 && (
          <p className="mt-2 mb-0">
            Tout est facultatif : vous pouvez passer chaque étape et tout changer plus tard dans votre profil.
          </p>
        )}
      </div>

      {error && (
        <Alert tone="danger" title="Vos choix n'ont pas pu être enregistrés.">
          {error}
        </Alert>
      )}

      <form onSubmit={next} className="flex flex-col gap-6 rounded-card bg-papier p-6 shadow-plat">
        {step === 0 && <FoodFields value={prefs} onChange={setPrefs} />}
        {step === 1 && <CategoryFields value={prefs} onChange={setPrefs} />}
        {step === 2 && <NeedsFields value={prefs} onChange={setPrefs} />}

        <div className="flex flex-wrap items-center gap-3 border-t-2 border-dashed border-sable-300 pt-4">
          <Button type="submit" disabled={saving}>
            {last ? (saving ? 'Enregistrement…' : 'Terminer') : 'Continuer'}
          </Button>
          {step > 0 && (
            <Button type="button" variant="neutral" onClick={() => setStep(step - 1)} disabled={saving}>
              Retour
            </Button>
          )}
          {/* Passer garde l'étape telle quelle : rien n'est rempli à la place du villageois */}
          <Button
            type="button"
            variant="link"
            disabled={saving}
            onClick={() => (last ? void finish(prefs) : setStep(step + 1))}
          >
            Passer cette étape
          </Button>
        </div>
      </form>
    </div>
  )
}
