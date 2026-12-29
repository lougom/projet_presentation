// Retour de la page de paiement Stripe (issue #17) : la commande n'est confirmée que quand le serveur a la preuve
// du paiement (webhook Stripe), jamais parce que le navigateur est revenu sur cette page.
import { useEffect, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { fetchMyOrder, type OrderDetail } from '../api/auth'
import { cancelPayment, syncPayment, type OrderStatus } from '../api/payment'
import { ApiError } from '../api/products'
import { Alert } from '../components/ui/Alert'
import { Ribbon } from '../components/ui/Ribbon'
import { useCart } from '../lib/cart'
import { formatBells } from '../lib/format'
import { useChannel } from '../lib/realtime'

// Si le webhook tarde : on redemande à Stripe toutes les 3 s, 10 fois au plus
const POLL_MS = 3000
const POLL_MAX = 10

const TITLES: Record<OrderStatus, string> = {
  pending: 'Paiement en cours de confirmation…',
  paid: 'Commande confirmée',
  cancelled: 'Paiement annulé',
  failed: 'Paiement refusé',
}

const linkClass =
  'inline-flex min-h-12 items-center rounded-full bg-terracotta-500 px-6 font-bold text-white no-underline shadow-bouton hover:bg-terracotta-700 hover:text-white'

export function OrderPage() {
  const { orderId = '' } = useParams()
  const [params] = useSearchParams()
  const cancelled = params.get('annule') === '1'
  const { reload } = useCart()
  const [status, setStatus] = useState<OrderStatus | null>(null)
  const [order, setOrder] = useState<OrderDetail | null>(null)
  const [error, setError] = useState<'not_found' | 'stripe_down' | null>(null)
  const [slow, setSlow] = useState(false)
  const polls = useRef(0)
  // reload change à chaque mise à jour du panier : gardé dans une ref pour ne pas relancer l'effet en boucle
  const reloadCart = useRef(reload)
  useEffect(() => {
    reloadCart.current = reload
  })

  // Premier passage : annulation (« Retour » depuis Stripe) ou vérification du paiement
  useEffect(() => {
    let stop = false
    const first = cancelled ? cancelPayment(orderId) : syncPayment(orderId)
    first
      .then((result) => !stop && setStatus(result.status))
      .catch((err) => {
        if (stop) return
        if (err instanceof ApiError && err.status === 404) setError('not_found')
        else {
          // Stripe ne répond pas : la commande reste en attente, le webhook la confirmera plus tard
          setError('stripe_down')
          setStatus('pending')
        }
      })
    return () => {
      stop = true
    }
  }, [orderId, cancelled])

  // Confirmation en direct (canal « orders », issue #8) dès que le webhook arrive
  useChannel<{ orderId: string; status: OrderStatus }>(
    'orders',
    ({ data }) => {
      if (data.orderId === orderId) setStatus(data.status)
    },
    () => void syncPayment(orderId).then((r) => setStatus(r.status)).catch(() => undefined),
  )

  // Filet de sécurité si le temps réel est coupé : on redemande au serveur, qui demande à Stripe
  useEffect(() => {
    if (status !== 'pending') return
    const timer = setInterval(() => {
      polls.current += 1
      if (polls.current > POLL_MAX) {
        setSlow(true)
        clearInterval(timer)
        return
      }
      void syncPayment(orderId).then((r) => setStatus(r.status)).catch(() => undefined)
    }, POLL_MS)
    return () => clearInterval(timer)
  }, [status, orderId])

  // Détail de la commande, et panier relu une fois payé (le serveur a retiré les produits achetés)
  useEffect(() => {
    if (!status) return
    void fetchMyOrder(orderId).then(setOrder).catch(() => undefined)
    if (status === 'paid') void reloadCart.current().catch(() => undefined)
  }, [status, orderId])

  useEffect(() => {
    document.title = `${status ? TITLES[status] : 'Commande'} · Flowshopper`
  }, [status])

  if (error === 'not_found') {
    return (
      <div className="flex flex-col items-start gap-4">
        <h1 className="m-0 text-4xl font-bold">Cette commande est introuvable</h1>
        <Link to="/panier" className={linkClass}>
          Revenir au panier
        </Link>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center gap-6">
      <Ribbon>
        <h1 className="m-0 text-3xl font-bold sm:text-4xl">{status ? TITLES[status] : 'Commande'}</h1>
      </Ribbon>

      {/* Lu par le lecteur d'écran à chaque changement d'état, sans déplacer le focus */}
      <div aria-live="polite" aria-atomic="true" className="flex w-full max-w-2xl flex-col gap-4">
        {!status && <p className="m-0 text-center">Vérification du paiement…</p>}
        {status === 'pending' && (
          <Alert tone="warning" title="Nous attendons la confirmation de Stripe.">
            {slow || error === 'stripe_down'
              ? "Cela prend plus de temps que prévu. Vous pouvez quitter cette page : la commande sera confirmée dès que Stripe nous répond, et vous ne serez pas débité deux fois."
              : 'Cela prend en général quelques secondes.'}
          </Alert>
        )}
        {status === 'paid' && <Alert tone="success" title="Paiement reçu, merci !">Votre commande est enregistrée.</Alert>}
        {status === 'cancelled' && (
          <Alert tone="warning" title="Aucun paiement n'a été fait.">
            Votre panier est gardé : vous pouvez le modifier ou réessayer.
          </Alert>
        )}
        {status === 'failed' && (
          <Alert tone="danger" title="Le paiement n'est pas passé.">
            Rien n'a été débité. Votre panier est gardé : vous pouvez réessayer avec un autre moyen de paiement.
          </Alert>
        )}
      </div>

      {order && order.items.length > 0 && (
        <section aria-labelledby="detail" className="flex w-full max-w-2xl flex-col gap-3 rounded-card bg-papier p-6 shadow-plat">
          <h2 id="detail" className="m-0 font-sans text-xl font-extrabold">
            {order.number ? `Commande n° ${order.number}` : 'Votre commande'}
          </h2>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {order.items.map((item) => (
              <li key={item.productId} className="flex justify-between gap-4">
                <span>
                  {item.quantity} × {item.name}
                </span>
                <span className="font-bold">{formatBells((item.unitPriceBells ?? item.currentPriceBells) * item.quantity)}</span>
              </li>
            ))}
          </ul>
          {order.totalBells !== null && (
            <p className="m-0 flex justify-between border-t-2 border-dashed border-sable-300 pt-3 text-lg font-extrabold">
              <span>Total</span>
              <span>{formatBells(order.totalBells)}</span>
            </p>
          )}
        </section>
      )}

      <div className="flex flex-wrap justify-center gap-3">
        {status === 'paid' ? (
          <>
            <Link to="/catalogue" className={linkClass}>
              Continuer mes courses
            </Link>
            <Link to="/profil" className="inline-flex min-h-12 items-center px-4 font-bold">
              Voir mes commandes
            </Link>
          </>
        ) : (
          status && status !== 'pending' && (
            <Link to="/panier" className={linkClass}>
              Revenir au panier
            </Link>
          )
        )}
      </div>
    </div>
  )
}
