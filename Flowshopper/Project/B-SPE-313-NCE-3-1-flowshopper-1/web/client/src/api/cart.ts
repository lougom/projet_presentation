// Appels du front pour le panier : le lire, changer une quantité, retirer un produit.
import type { Product } from '../types'
import { ApiError, type ApiProduct, toProduct } from './products'

const apiUrl = import.meta.env.VITE_API_URL ?? ''

// D'où vient l'ajout (cart_item.added_from côté serveur), pour les statistiques du back-office.
export type CartSource = 'manual' | 'usual_cart' | 'trending' | 'dont_forget' | 'similar' | 'for_you' | 'cold_start' | 'search_reorder'

export type CartLine = { product: Product; quantity: number; addedFrom: CartSource; available: boolean }

export type Cart = { items: CartLine[]; itemCount: number; totalBells: number }

type ApiCart = Omit<Cart, 'items'> & { items: (Omit<CartLine, 'product'> & { product: ApiProduct })[] }

async function send<T>(method: string, path: string, body?: unknown): Promise<T> {
  const response = await fetch(`${apiUrl}/api${path}`, {
    method,
    credentials: 'include',
    headers: body === undefined ? undefined : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (!response.ok) {
    const data: { error?: { code: string; message: string; details?: Record<string, unknown> } } = await response.json().catch(() => ({}))
    const error = new ApiError(response.status, data.error?.message ?? `Le serveur a répondu avec l'erreur ${response.status}.`, data.error?.code)
    throw Object.assign(error, { details: data.error?.details })
  }
  return response.json()
}

const toCart = (cart: ApiCart): Cart => ({ ...cart, items: cart.items.map((line) => ({ ...line, product: toProduct(line.product) })) })

export const fetchCart = async () => toCart(await send<ApiCart>('GET', '/me/cart'))

export const setCartQuantity = async (productId: string, quantity: number, addedFrom: CartSource = 'manual') =>
  toCart(await send<ApiCart>('PUT', `/me/cart/items/${encodeURIComponent(productId)}`, { quantity, addedFrom }))

export const removeFromCart = async (productId: string) =>
  toCart(await send<ApiCart>('DELETE', `/me/cart/items/${encodeURIComponent(productId)}`))

export const clearCart = async () => toCart(await send<ApiCart>('DELETE', '/me/cart'))

// Issue #15 : remet dans le panier une commande passée (sans orderId : la dernière commande payée)
export type Reorder = { orderId: string; added: { productId: string; quantity: number }[]; outOfStock: Product[]; cart: Cart }

export async function reorderCart(orderId?: string): Promise<Reorder> {
  const data = await send<Omit<Reorder, 'cart' | 'outOfStock'> & { cart: ApiCart; outOfStock: ApiProduct[] }>(
    'POST',
    '/me/cart/reorder',
    orderId ? { orderId } : {},
  )
  return { ...data, cart: toCart(data.cart), outOfStock: data.outOfStock.map(toProduct) }
}

// Route de paiement de l'issue #17 (Sarra) : renvoie l'adresse de la page de paiement Stripe.
export const startCheckout = () => send<{ url: string }>('POST', '/checkout')
