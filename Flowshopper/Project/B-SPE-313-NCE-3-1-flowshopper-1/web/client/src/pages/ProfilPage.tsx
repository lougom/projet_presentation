// Profil du villageois connecté : préférences déclarées et historique de commandes (issue #6).
import { useEffect, useId, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { fetchMyOrder, fetchMyOrders, type Consents, type OrderDetail, type OrderSummary } from '../api/auth'
import { Alert } from '../components/ui/Alert'
import { Button } from '../components/ui/Button'
import { TrashIcon } from '../components/ui/icons'
import { useAuth, useVillager } from '../lib/auth'
import { useCart } from '../lib/cart'
import { ALLERGENS, DIETS } from '../lib/preferences'
import { rayonByKey } from '../lib/rayons'

const dateFormat = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`

function PreferenceList({ label, values, empty }: { label: string; values: string[]; empty: string }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="font-bold">{label}</dt>
      <dd className="m-0">{values.length ? values.join(', ') : <span className="text-cacao-500">{empty}</span>}</dd>
    </div>
  )
}

function OrderItem({ order }: { order: OrderSummary }) {
  const detailId = useId()
  const [open, setOpen] = useState(false)
  const [detail, setDetail] = useState<OrderDetail | null>(null)
  const [failed, setFailed] = useState(false)
  const { reorder } = useCart()
  const date = dateFormat.format(new Date(order.createdAt))

  async function toggle() {
    setOpen((value) => !value)
    if (!detail) {
      try {
        setDetail(await fetchMyOrder(order.id))
      } catch {
        setFailed(true)
      }
    }
  }

  return (
    <li className="flex flex-col gap-3 rounded-2xl border-2 border-sable-300 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="m-0 text-xl font-bold">Commande du {date}</h3>
          <p className="m-0 text-cacao-500">
            {plural(order.productCount, 'produit')} · {plural(order.itemCount, 'article')}
            {order.totalBells !== null && ` · ${order.totalBells} clochettes`}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="neutral" aria-expanded={open} aria-controls={detailId} onClick={toggle}>
            {open ? 'Masquer le détail' : 'Voir le détail'}
          </Button>
          {/* Issue #15 : les produits de cette commande remis dans le panier */}
          <Button variant="secondary" aria-label={`Refaire ce panier, commande du ${date}`} onClick={() => void reorder(order.id)}>
            Refaire ce panier
          </Button>
        </div>
      </div>
      <div id={detailId} hidden={!open}>
        {failed && <Alert tone="danger" title="Détail indisponible.">Réessayez plus tard.</Alert>}
        {!failed && !detail && open && <p role="status" className="m-0">Chargement…</p>}
        {detail && (
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            {detail.items.map((item) => (
              <li key={item.productId}>
                {item.quantity} × {item.name}
              </li>
            ))}
          </ul>
        )}
      </div>
    </li>
  )
}

// Deux consentements séparés (RGPD). Aucun événement n'est envoyé sans le consentement de sa finalité (issue #7).
function ConsentSection({ initial }: { initial: Consents }) {
  const { updateConsents } = useAuth()
  const personalizationHelp = useId()
  const analyticsHelp = useId()
  const [choices, setChoices] = useState(initial)
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setStatus('saving')
    try {
      await updateConsents(choices)
      setStatus('saved')
    } catch {
      setStatus('error')
    }
  }

  const option = (key: keyof Consents, label: string, helpId: string, help: string) => (
    <div className="flex items-start gap-3">
      <input
        id={`consent-${key}`}
        type="checkbox"
        checked={choices[key]}
        onChange={(event) => {
          setChoices({ ...choices, [key]: event.target.checked })
          setStatus('idle')
        }}
        aria-describedby={helpId}
        className="mt-1 size-6 shrink-0 accent-terracotta-500"
      />
      <div className="flex flex-col gap-1">
        <label htmlFor={`consent-${key}`} className="font-bold">
          {label}
        </label>
        <p id={helpId} className="m-0 text-cacao-500">
          {help}
        </p>
      </div>
    </div>
  )

  return (
    <section aria-labelledby="confidentialite" className="flex flex-col gap-3">
      <h2 id="confidentialite" className="m-0 text-2xl font-bold">
        Mes choix de confidentialité
      </h2>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4 rounded-2xl bg-white p-4">
        <fieldset className="m-0 flex flex-col gap-4 border-0 p-0">
          <legend className="sr-only">Ce que vous acceptez</legend>
          {option(
            'personalization',
            'Personnaliser mes suggestions',
            personalizationHelp,
            "Les produits que vous regardez et achetez servent à vous proposer des produits pour vous. Sans ce choix, vous voyez les produits populaires de l'île.",
          )}
          {option(
            'analytics',
            "Mesurer l'usage du site",
            analyticsHelp,
            "Les pages vues et les suggestions utilisées aident l'équipe de Nook à améliorer la boutique.",
          )}
        </fieldset>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={status === 'saving'}>
            Enregistrer mes choix
          </Button>
          <p role="status" className="m-0">
            {status === 'saved' && 'Vos choix sont enregistrés.'}
          </p>
        </div>
        {status === 'error' && <Alert tone="danger" title="Enregistrement impossible.">Réessayez dans un instant.</Alert>}
      </form>
    </section>
  )
}

export function ProfilPage() {
  const villager = useVillager()
  const { signOut } = useAuth()
  const navigate = useNavigate()
  const [orders, setOrders] = useState<OrderSummary[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading')
  const [announce, setAnnounce] = useState('')

  useEffect(() => {
    document.title = 'Mon profil · Flowshopper'
  }, [])

  useEffect(() => {
    let cancelled = false
    fetchMyOrders(page)
      .then((data) => {
        if (cancelled) return
        setOrders((previous) => (page === 1 ? data.items : [...previous, ...data.items]))
        setTotal(data.total)
        setStatus('ok')
        if (page > 1) setAnnounce(`${plural(data.items.length, 'commande')} de plus affichées.`)
      })
      .catch(() => !cancelled && setStatus('error'))
    return () => {
      cancelled = true
    }
  }, [page])

  if (!villager) return null // RequireVillager s'en occupe

  async function handleSignOut() {
    // On quitte la page d'abord : sinon, la protection du profil renverrait vers la connexion
    navigate('/catalogue')
    await signOut()
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="m-0 text-4xl font-bold">Bonjour {villager.displayName ?? villager.id}</h1>
        <div className="flex flex-wrap gap-3">
          {/* Visible sans défiler ; l'effacement lui-même, avec sa confirmation, est dans « Mes données » */}
          <Link
            to="/mes-donnees#effacer"
            className="inline-flex min-h-12 items-center gap-2 rounded-full border-2 border-framboise-700 bg-framboise-50 px-6 font-bold text-framboise-700 no-underline hover:bg-framboise-700 hover:text-white"
          >
            <TrashIcon size={20} />
            Effacer mon compte
          </Link>
          <Button variant="neutral" onClick={handleSignOut}>
            Se déconnecter
          </Button>
        </div>
      </div>

      {!villager.onboardingDone && (
        <Alert tone="warning" title="Dites-nous ce que vous mangez.">
          Régimes, allergies, rayons préférés : deux minutes, et vos suggestions vous ressemblent.{' '}
          <Link to="/bienvenue?suite=%2Fprofil">Commencer</Link>
        </Alert>
      )}

      <section aria-labelledby="preferences" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="preferences" className="m-0 text-2xl font-bold">
            Mes préférences
          </h2>
          {/* Modifiable à tout moment (issue #18) */}
          <Link to="/profil/preferences" className="font-bold">
            Modifier mes préférences
          </Link>
        </div>
        <dl className="m-0 grid gap-4 rounded-2xl bg-white p-4 sm:grid-cols-3">
          <PreferenceList label="Régimes" values={villager.declaredDiets.map((d) => DIETS[d]?.label ?? d)} empty="Aucun déclaré" />
          <PreferenceList label="Allergies" values={villager.declaredAllergens.map((a) => ALLERGENS[a] ?? a)} empty="Aucune déclarée" />
          <PreferenceList
            label="Rayons favoris"
            values={villager.favoriteCategories.map((c) => rayonByKey(c)?.name ?? c)}
            empty="Aucun déclaré"
          />
        </dl>
      </section>

      <ConsentSection initial={villager.consents} />

      <section aria-labelledby="commandes" className="flex flex-col gap-3">
        <h2 id="commandes" className="m-0 text-2xl font-bold">
          Mes commandes {status === 'ok' && <span className="text-cacao-500">({total})</span>}
        </h2>
        {status === 'loading' && <p role="status">Chargement de vos commandes…</p>}
        {status === 'error' && <Alert tone="danger" title="Historique indisponible.">Réessayez dans un instant.</Alert>}
        {status === 'ok' && total === 0 && <p className="m-0">Vous n'avez pas encore passé de commande.</p>}
        {orders.length > 0 && (
          <ol className="m-0 flex list-none flex-col gap-3 p-0">
            {orders.map((order) => (
              <OrderItem key={order.id} order={order} />
            ))}
          </ol>
        )}
        {orders.length < total && (
          <Button variant="secondary" onClick={() => setPage((value) => value + 1)} className="self-start">
            Voir plus de commandes
          </Button>
        )}
        <p role="status" className="sr-only">
          {announce}
        </p>
      </section>
    </div>
  )
}
