// Inscription d'un nouveau villageois (issue #20) : un prénom facultatif, et c'est tout.
// L'identifiant (V-1001…) est attribué par le site, puis le premier passage enchaîne directement.
import { useEffect, useId, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { Alert } from '../components/ui/Alert'
import { Button } from '../components/ui/Button'
import { useAuth } from '../lib/auth'

const NAME_MAX = 40

export function SignupPage() {
  const { state, signUp, updateConsents } = useAuth()
  const navigate = useNavigate()
  const nameId = useId()
  const hintId = useId()
  const [name, setName] = useState('')
  // Deux choix séparés, rien de pré-coché (issue #21)
  const [personalization, setPersonalization] = useState(false)
  const [analytics, setAnalytics] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    document.title = 'Créer mon compte · Flowshopper'
  }, [])

  // Déjà connecté (et pas en train de s'inscrire) : rien à créer
  if (!submitting && state.status === 'signedIn' && state.me.kind === 'villager') return <Navigate to="/profil" replace />

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      await signUp(name.trim())
      if (personalization || analytics) await updateConsents({ personalization, analytics })
      // Enchaînement direct vers le premier passage (#18), qui affiche l'identifiant à noter
      navigate('/bienvenue?suite=%2Fcatalogue', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue')
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <h1 className="m-0 text-4xl font-bold">Créer mon compte</h1>
      <p className="m-0">
        Vous recevez un identifiant de villageois pour vous reconnecter, puis vous nous dites ce que vous mangez. Aucune adresse
        e-mail, aucun mot de passe.
      </p>

      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4 rounded-3xl bg-white p-6 shadow-[0_6px_0_var(--color-sable-300)]">
        {error && (
          <Alert tone="danger" title="Le compte n'a pas pu être créé.">
            {error}
          </Alert>
        )}
        <div className="flex flex-col gap-2">
          <label htmlFor={nameId} className="text-xl font-bold">
            Comment voulez-vous qu'on vous appelle ? <span className="font-normal text-cacao-500">(facultatif)</span>
          </label>
          <p id={hintId} className="m-0 text-cacao-500">
            Seulement pour vous dire bonjour sur le site.
          </p>
          <input
            id={nameId}
            name="displayName"
            type="text"
            value={name}
            maxLength={NAME_MAX}
            onChange={(event) => setName(event.target.value)}
            autoComplete="nickname"
            aria-describedby={hintId}
            className="min-h-14 rounded-2xl border-2 border-sable-500 bg-white px-5 text-xl text-cacao-900 focus:border-terracotta-500"
          />
        </div>
        <fieldset className="m-0 flex flex-col gap-3 border-0 p-0">
          <legend className="mb-1 p-0 text-xl font-bold">
            Vos choix <span className="font-normal text-cacao-500">(facultatifs, modifiables à tout moment)</span>
          </legend>
          <label className="flex cursor-pointer items-start gap-3">
            <input type="checkbox" checked={personalization} onChange={(e) => setPersonalization(e.target.checked)} className="mt-1 size-5.5" />
            <span>
              <span className="font-bold">Personnaliser mes suggestions</span>
              <span className="block text-cacao-500">Les produits que vous regardez et achetez servent à vous proposer des produits pour vous.</span>
            </span>
          </label>
          <label className="flex cursor-pointer items-start gap-3">
            <input type="checkbox" checked={analytics} onChange={(e) => setAnalytics(e.target.checked)} className="mt-1 size-5.5" />
            <span>
              <span className="font-bold">Mesurer l'usage du site</span>
              <span className="block text-cacao-500">Les pages vues aident l'équipe de Nook à améliorer la boutique.</span>
            </span>
          </label>
        </fieldset>

        <Button type="submit" size="lg" disabled={submitting}>
          {submitting ? 'Création…' : 'Créer mon compte'}
        </Button>
      </form>

      <p className="m-0">
        Vous avez déjà un identifiant ? <Link to="/connexion">Se connecter</Link>
      </p>
    </div>
  )
}
