// Panier partagé par toute l'application (issue #13) : compteur de l'en-tête, boutons « Ajouter », page /panier.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { type Cart, type CartSource, clearCart, fetchCart, removeFromCart, reorderCart, setCartQuantity } from '../api/cart'
import { ApiError } from '../api/products'
import type { Product } from '../types'
import { useVillager } from './auth'
import { track } from './tracker'

type Notice = { id: number; message: string; tone: 'success' | 'error'; showCartLink: boolean }

type CartContextValue = {
  cart: Cart | null
  count: number
  // requestId : liste de suggestions d'où vient l'ajout (contrat, section 4). Renvoie true si le produit a été ajouté.
  add: (product: Product, quantity?: number, from?: CartSource, requestId?: string | null) => Promise<boolean>
  setQuantity: (product: Product, quantity: number) => Promise<void>
  remove: (product: Product) => Promise<void>
  clear: () => Promise<void>
  notify: (message: string, tone?: Notice['tone']) => void
  // Refait une commande passée (la dernière payée sans orderId), puis ouvre le panier (issue #15)
  reorder: (orderId?: string) => Promise<void>
  // Relit le panier depuis le serveur (après un paiement, le serveur a retiré les produits achetés : #17)
  reload: () => Promise<void>
}

const CartContext = createContext<CartContextValue | null>(null)

const errorMessage = (error: unknown) => (error instanceof Error ? error.message : 'Le panier n\'a pas pu être mis à jour.')

export function CartProvider({ children }: { children: ReactNode }) {
  const villager = useVillager()
  const navigate = useNavigate()
  const location = useLocation()
  const villagerId = villager?.id ?? null
  // Le panier est rangé avec le villageois à qui il appartient : après une déconnexion, il n'est plus affiché.
  const [stored, setStored] = useState<{ villagerId: string; cart: Cart } | null>(null)
  const cart = villagerId && stored?.villagerId === villagerId ? stored.cart : null
  const setCart = useCallback((data: Cart) => villagerId && setStored({ villagerId, cart: data }), [villagerId])
  const [notice, setNotice] = useState<Notice | null>(null)
  const noticeId = useRef(0)

  const notify = useCallback((message: string, tone: Notice['tone'] = 'success', showCartLink = false) => {
    noticeId.current += 1
    setNotice({ id: noticeId.current, message, tone, showCartLink })
  }, [])

  // Le panier suit le compte : rechargé à la connexion, oublié à la déconnexion.
  useEffect(() => {
    if (!villagerId) return
    let cancelled = false
    fetchCart()
      .then((data) => !cancelled && setStored({ villagerId, cart: data }))
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [villagerId])

  // Le message disparaît seul au bout de 6 secondes ; il a déjà été lu par le lecteur d'écran.
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice((current) => (current?.id === notice.id ? null : current)), 6000)
    return () => clearTimeout(timer)
  }, [notice])

  const value = useMemo<CartContextValue>(() => {
    const quantityOf = (id: string) => cart?.items.find((line) => line.product.id === id)?.quantity ?? 0
    // Renvoie true si le serveur a accepté le changement.
    const run = async (action: () => Promise<Cart>, success?: string) => {
      try {
        setCart(await action())
        if (success) notify(success, 'success', true)
        return true
      } catch (error) {
        notify(errorMessage(error), 'error')
        return false
      }
    }
    return {
      cart,
      count: cart?.itemCount ?? 0,
      add: async (product, quantity = 1, from = 'manual', requestId = null) => {
        // Sans compte, le panier ne peut pas être gardé : on passe par la connexion, puis retour ici.
        if (!villager) {
          navigate(`/connexion?suite=${encodeURIComponent(location.pathname + location.search)}`)
          return false
        }
        const total = quantityOf(product.id) + quantity
        const done = await run(() => setCartQuantity(product.id, total, from), `${product.name} ajouté au panier (${total} au total).`)
        // Événements du contrat (section 4), envoyés seulement avec le consentement (issue #7).
        if (done) track('cart_item_added', { productId: product.id, quantity, addedFrom: from, ...(requestId && { requestId }) })
        return done
      },
      setQuantity: async (product, quantity) => {
        const change = quantity - quantityOf(product.id)
        if (!(await run(() => setCartQuantity(product.id, quantity)))) return
        if (change > 0) track('cart_item_added', { productId: product.id, quantity: change, addedFrom: 'manual' })
        if (change < 0) track('cart_item_removed', { productId: product.id, quantity: -change })
      },
      remove: async (product) => {
        const quantity = quantityOf(product.id)
        if (await run(() => removeFromCart(product.id), `${product.name} retiré du panier.`)) {
          track('cart_item_removed', { productId: product.id, quantity })
        }
      },
      clear: async () => {
        const lines = cart?.items ?? []
        if (await run(() => clearCart(), 'Le panier a été vidé.')) {
          for (const line of lines) track('cart_item_removed', { productId: line.product.id, quantity: line.quantity })
        }
      },
      reorder: async (orderId) => {
        if (!villager) {
          navigate(`/connexion?suite=${encodeURIComponent(location.pathname + location.search)}`)
          return
        }
        try {
          const result = await reorderCart(orderId)
          setCart(result.cart)
          for (const { productId, quantity } of result.added) track('cart_item_added', { productId, quantity, addedFrom: 'usual_cart' })
          track('feature_used', { name: 'usual_cart_reorder' })
          // Les produits en rupture sont signalés sur la page du panier, avec un remplacement proposé
          navigate('/panier', { state: { outOfStock: result.outOfStock } })
          const count = result.added.length
          notify(count === 0 ? 'Ces produits sont déjà dans votre panier.' : `${count} produit${count > 1 ? 's' : ''} remis dans votre panier.`)
        } catch (error) {
          notify(
            error instanceof ApiError && error.code === 'order_not_found' ? "Vous n'avez pas encore de commande à refaire." : errorMessage(error),
            'error',
          )
        }
      },
      notify: (message, tone) => notify(message, tone),
      reload: async () => {
        if (villager) setCart(await fetchCart())
      },
    }
  }, [cart, setCart, villager, navigate, location.pathname, location.search, notify])

  return (
    <CartContext.Provider value={value}>
      {children}
      {/* Message après chaque ajout ou retrait : visible en bas de l'écran et lu par le lecteur d'écran. */}
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-20 flex justify-center px-4">
        {notice && (
          <p
            className={`pointer-events-auto m-0 flex flex-wrap items-center gap-3 rounded-full px-5 py-3 font-bold shadow-plat ${
              notice.tone === 'success' ? 'bg-cacao-900 text-white' : 'bg-framboise-50 text-framboise-700'
            }`}
          >
            {notice.message}
            {notice.showCartLink && location.pathname !== '/panier' && (
              <Link to="/panier" className="text-white underline hover:text-white">
                Voir le panier
              </Link>
            )}
          </p>
        )}
      </div>
    </CartContext.Provider>
  )
}

export function useCart() {
  const value = useContext(CartContext)
  if (!value) throw new Error('useCart doit être utilisé dans <CartProvider>')
  return value
}
