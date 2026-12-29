// Connexion de l'équipe de Nook au back-office (issue #6).
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { ApiError } from '../../api/products'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { safeNext, useAuth } from '../../lib/auth'

const fieldClass =
  'min-h-14 rounded-2xl border-2 border-sable-500 bg-white px-5 text-xl text-cacao-900 focus:border-terracotta-500 aria-invalid:border-framboise-700'

export function StaffSignInPage() {
  const { state, signInAsStaff } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = safeNext(params.get('suite'), '/admin')

  const staffId = useId()
  const passwordId = useId()
  const idRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    document.title = 'Connexion au back-office · Flowshopper'
  }, [])

  if (state.status === 'signedIn' && state.me.kind === 'staff') return <Navigate to={next} replace />

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const id = String(form.get('staffId') ?? '').trim()
    const password = String(form.get('password') ?? '')
    if (!id || !password) {
      setError('Entrez votre identifiant et votre mot de passe.')
      idRef.current?.focus()
      return
    }
    setSubmitting(true)
    try {
      await signInAsStaff(id, password)
      navigate(next, { replace: true })
    } catch (err) {
      setError(
        err instanceof ApiError && err.code === 'invalid_credentials'
          ? 'Identifiant ou mot de passe incorrect.'
          : 'La connexion a échoué. Réessayez dans un instant.',
      )
      idRef.current?.focus()
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <h1 className="m-0 text-4xl font-bold">Back-office de Nook</h1>
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4 rounded-3xl bg-white p-6 shadow-[0_6px_0_var(--color-sable-300)]">
        {error && <Alert tone="danger" title="Connexion impossible.">{error}</Alert>}
        <div className="flex flex-col gap-2">
          <label htmlFor={staffId} className="text-xl font-bold">
            Identifiant
          </label>
          <input ref={idRef} id={staffId} name="staffId" type="text" autoComplete="username" spellCheck={false}
            aria-invalid={error ? true : undefined} className={fieldClass} />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor={passwordId} className="text-xl font-bold">
            Mot de passe
          </label>
          <input id={passwordId} name="password" type="password" autoComplete="current-password"
            aria-invalid={error ? true : undefined} className={fieldClass} />
        </div>
        <Button type="submit" size="lg" disabled={submitting}>
          {submitting ? 'Connexion…' : 'Se connecter'}
        </Button>
      </form>
      <p className="m-0">
        Vous êtes un villageois ? <Link to="/connexion">Connexion à la boutique</Link>
      </p>
    </div>
  )
}
