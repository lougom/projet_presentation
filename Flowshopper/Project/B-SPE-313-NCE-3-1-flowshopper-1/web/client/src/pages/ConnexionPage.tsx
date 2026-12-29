// Connexion d'un villageois avec son identifiant (issue #6). Choix expliqué dans web/ARCHITECTURE.md.
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { ApiError } from '../api/products'
import { Alert } from '../components/ui/Alert'
import { Button } from '../components/ui/Button'
import { safeNext, useAuth } from '../lib/auth'

const VILLAGER_ID = /^V-S?\d{4,}$/

function errorMessage(error: unknown, villagerId: string) {
  if (error instanceof ApiError && error.code === 'villager_not_found') {
    return `Aucun villageois ne s'appelle ${villagerId}. Vérifiez les chiffres de votre identifiant.`
  }
  return 'La connexion a échoué. Réessayez dans un instant.'
}

export function ConnexionPage() {
  const { state, signInAsVillager } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  // Sans destination précise, chaque reconnexion passe par « Bon retour » (la première visite, elle, par « Bienvenue »)
  const next = safeNext(params.get('suite'), '/bon-retour')

  const inputId = useId()
  const hintId = useId()
  const errorId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [value, setValue] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    document.title = 'Se connecter · Flowshopper'
  }, [])

  // Déjà connecté : pas besoin de repasser par le formulaire
  if (state.status === 'signedIn' && state.me.kind === 'villager') return <Navigate to={next} replace />

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const villagerId = value.trim().toUpperCase()
    let message: string | null = null
    if (!villagerId) message = 'Entrez votre identifiant de villageois.'
    else if (!VILLAGER_ID.test(villagerId)) message = 'Votre identifiant commence par V- suivi de 4 chiffres, par exemple V-0042.'

    if (!message) {
      setSubmitting(true)
      try {
        await signInAsVillager(villagerId)
        navigate(next, { replace: true })
        return
      } catch (err) {
        message = errorMessage(err, villagerId)
      } finally {
        setSubmitting(false)
      }
    }
    setError(message)
    // Le focus revient sur le champ : le lecteur d'écran lit le champ et son erreur, le clavier peut corriger tout de suite
    inputRef.current?.focus()
  }

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <h1 className="m-0 text-4xl font-bold">Se connecter</h1>

      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4 rounded-3xl bg-white p-6 shadow-[0_6px_0_var(--color-sable-300)]">
        {error && <Alert tone="danger" title="Connexion impossible." >{error}</Alert>}

        <div className="flex flex-col gap-2">
          <label htmlFor={inputId} className="text-xl font-bold">
            Identifiant de villageois
          </label>
          <p id={hintId} className="m-0 text-cacao-500">
            Il commence par V-, par exemple V-0042.
          </p>
          <input
            ref={inputRef}
            id={inputId}
            name="villagerId"
            type="text"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            autoComplete="username"
            autoCapitalize="characters"
            spellCheck={false}
            aria-describedby={error ? `${hintId} ${errorId}` : hintId}
            aria-invalid={error ? true : undefined}
            className="min-h-14 rounded-2xl border-2 border-sable-500 bg-white px-5 text-xl text-cacao-900 focus:border-terracotta-500 aria-invalid:border-framboise-700"
          />
          {/* Copie de l'erreur liée au champ : relue quand le focus revient dessus */}
          {error && (
            <p id={errorId} className="sr-only">
              {error}
            </p>
          )}
        </div>

        <Button type="submit" size="lg" disabled={submitting}>
          {submitting ? 'Connexion…' : 'Se connecter'}
        </Button>
      </form>

      <p className="m-0">
        Nouveau sur l'île ? <Link to="/inscription">Créer mon compte</Link>
      </p>
      <p className="m-0">
        Vous faites partie de l'équipe de Nook ? <Link to="/admin/connexion">Connexion au back-office</Link>
      </p>
    </div>
  )
}
