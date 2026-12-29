// Suivi d'un paiement Stripe (issue #17). Démarrer le paiement : startCheckout dans api/cart.ts.
import { ApiError } from './products'

const apiUrl = import.meta.env.VITE_API_URL ?? ''

export type OrderStatus = 'pending' | 'paid' | 'failed' | 'cancelled'

async function post(path: string): Promise<{ orderId: string; status: OrderStatus }> {
  const response = await fetch(`${apiUrl}/api${path}`, { method: 'POST', credentials: 'include' })
  const body = await response.json().catch(() => null)
  if (!response.ok) {
    throw new ApiError(response.status, body?.error?.message ?? `Le serveur a répondu avec l'erreur ${response.status}.`, body?.error?.code)
  }
  return body
}

/** Où en est le paiement : le serveur demande à Stripe si le webhook n'est pas encore arrivé */
export const syncPayment = (orderId: string) => post(`/checkout/${encodeURIComponent(orderId)}/sync`)

/** Retour depuis Stripe sans payer : la page de paiement est fermée, le panier est gardé */
export const cancelPayment = (orderId: string) => post(`/checkout/${encodeURIComponent(orderId)}/cancel`)
