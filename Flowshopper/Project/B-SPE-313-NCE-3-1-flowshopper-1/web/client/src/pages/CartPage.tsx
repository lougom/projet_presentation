// Page panier : articles, quantités, budget (bonus #40), total et paiement.
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { startCheckout } from '../api/cart'
import { ApiError } from '../api/products'
import { BudgetGauge, CheaperAlternatives } from '../components/cart/Budget'
import { ProductImage } from '../components/product/ProductImage'
import { Suggestions } from '../components/product/Suggestions'
import { Alert } from '../components/ui/Alert'
import { Button } from '../components/ui/Button'
import { QuantityStepper } from '../components/ui/QuantityStepper'
import { Ribbon } from '../components/ui/Ribbon'
import { useVillager } from '../lib/auth'
import { useBudget } from '../lib/budget'
import { useCart } from '../lib/cart'
import { formatBells, formatUnitPrice } from '../lib/format'
import type { Product } from '../types'

const articles = (n: number) => `${n} ${n > 1 ? 'articles' : 'article'}`

export function CartPage() {
  const { cart, setQuantity, remove, clear } = useCart()
  // La page est réservée aux villageois connectés (RequireVillager)
  const villager = useVillager()
  const { budget, save: saveBudget } = useBudget(villager?.id ?? 'visiteur')
  const [confirmClear, setConfirmClear] = useState(false)
  const [paying, setPaying] = useState(false)
  const [payError, setPayError] = useState<string | null>(null)
  // Produits d'une commande refaite qui sont en rupture (issue #15) : signalés, avec un remplacement proposé
  const outOfStock: Product[] = (useLocation().state as { outOfStock?: Product[] } | null)?.outOfStock ?? []

  useEffect(() => {
    document.title = 'Mon panier · Flowshopper'
  }, [])

  if (!cart) {
    return <p role="status">Chargement du panier…</p>
  }

  const unavailable = cart.items.filter((line) => !line.available)

  async function pay() {
    setPaying(true)
    setPayError(null)
    try {
      const { url } = await startCheckout()
      window.location.assign(url)
    } catch (error) {
      // Tant que la route de paiement (#17) n'existe pas, le serveur répond 404 route_not_found.
      setPayError(
        error instanceof ApiError && error.code === 'route_not_found'
          ? "Le paiement en ligne n'est pas encore disponible."
          : error instanceof Error
            ? error.message
            : 'Le paiement n\'a pas pu démarrer.',
      )
      setPaying(false)
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col items-center gap-2.5 text-center">
        <Ribbon>
          <h1 className="m-0 text-3xl font-bold sm:text-4xl">Mon panier</h1>
        </Ribbon>
        <p className="m-0 min-h-8 rounded-full bg-cacao-500 px-4 py-0.5 font-bold text-white">
          {cart.items.length === 0 ? 'Vide' : `${articles(cart.itemCount)} · ${formatBells(cart.totalBells)}`}
        </p>
      </div>

      {outOfStock.length > 0 && (
        <section aria-label="Produits en rupture" className="flex flex-col gap-4">
          <Alert
            tone="warning"
            title={
              outOfStock.length > 1
                ? `${outOfStock.length} produits de votre commande sont en rupture de stock.`
                : '1 produit de votre commande est en rupture de stock.'
            }
          >
            Ils n'ont pas été ajoutés : {outOfStock.map((product) => product.name).join(', ')}.
          </Alert>
          {outOfStock.map((product) => (
            <Suggestions key={product.id} feature="similar" productId={product.id} purpose="replace" k={3} title={`Remplacer ${product.name} par…`} />
          ))}
        </section>
      )}

      {cart.items.length === 0 ? (
        <div className="flex flex-col items-start gap-4 rounded-card bg-papier p-6 shadow-plat">
          <h2 className="m-0 font-sans text-xl font-extrabold">Votre panier est vide.</h2>
          <p className="m-0 text-cacao-500">Ajoutez des produits depuis le catalogue ou la recherche.</p>
          <Link
            to="/catalogue"
            className="inline-flex min-h-12 items-center rounded-full bg-terracotta-500 px-6 font-bold text-white no-underline shadow-bouton hover:bg-terracotta-700 hover:text-white"
          >
            Voir le catalogue
          </Link>
        </div>
      ) : (
        <div className="flex flex-wrap items-start gap-8">
          <section aria-labelledby="articles" className="flex min-w-0 flex-[999_1_32rem] flex-col gap-4">
            <h2 id="articles" className="sr-only">
              Articles
            </h2>
            {unavailable.length > 0 && (
              <Alert tone="warning" title="Certains produits ne sont plus disponibles en quantité suffisante.">
                Ajustez la quantité ou retirez-les pour pouvoir payer.
              </Alert>
            )}
            <ul className="m-0 flex list-none flex-col gap-4 p-0">
              {cart.items.map(({ product, quantity, available }) => (
                <li key={product.id} className="flex flex-wrap items-center gap-4 rounded-card bg-papier p-4 shadow-plat">
                  <ProductImage category={product.category} className="size-20 shrink-0 [&>span]:hidden" />
                  <div className="flex min-w-0 flex-[1_1_14rem] flex-col gap-1">
                    <h3 className="m-0 font-sans text-lg leading-snug font-extrabold">
                      <Link to={`/produits/${product.id}`} className="text-cacao-900">
                        {product.name}
                      </Link>
                    </h3>
                    <p className="m-0 text-cacao-500">
                      {formatBells(product.price)} · {formatUnitPrice(product)}
                    </p>
                    {!available && (
                      <p className="m-0 font-bold text-framboise-700">
                        {product.stock === 0 ? 'En rupture de stock' : `Plus que ${product.stock} en stock`}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    {product.stock > 0 && (
                      <QuantityStepper
                        value={Math.min(quantity, product.stock)}
                        onChange={(value) => void setQuantity(product, value)}
                        itemName={product.name}
                        max={Math.min(product.stock, 99)}
                      />
                    )}
                    {!available && product.stock > 0 && (
                      <Button variant="secondary" onClick={() => void setQuantity(product, product.stock)}>
                        Passer à {product.stock}
                      </Button>
                    )}
                    <p className="m-0 w-32 text-right text-lg font-extrabold">
                      {available ? formatBells(product.price * quantity) : '—'}
                    </p>
                    <Button variant="link" onClick={() => void remove(product)} aria-label={`Retirer ${product.name} du panier`}>
                      Retirer
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
            {budget !== null && cart.totalBells > budget && (
              <CheaperAlternatives lines={cart.items} overBy={cart.totalBells - budget} />
            )}
            <div className="flex flex-wrap items-center gap-3">
              {confirmClear ? (
                <>
                  <p className="m-0 font-bold">Vider tout le panier ?</p>
                  <Button variant="secondary" onClick={() => void clear().then(() => setConfirmClear(false))}>
                    Oui, vider
                  </Button>
                  <Button variant="link" onClick={() => setConfirmClear(false)}>
                    Annuler
                  </Button>
                </>
              ) : (
                <Button variant="link" onClick={() => setConfirmClear(true)}>
                  Vider le panier
                </Button>
              )}
            </div>
          </section>

          <aside aria-labelledby="recap" className="flex w-full flex-col gap-4 rounded-card bg-papier p-6 shadow-plat lg:w-80 lg:shrink-0">
            <h2 id="recap" className="m-0 font-sans text-xl font-extrabold">
              Récapitulatif
            </h2>
            <dl className="m-0 grid grid-cols-[1fr_auto] gap-y-2">
              <dt>Articles</dt>
              <dd className="m-0 text-right font-bold">{cart.itemCount}</dd>
              <dt className="text-lg font-extrabold">Total</dt>
              <dd className="m-0 text-right text-2xl font-extrabold">{formatBells(cart.totalBells)}</dd>
            </dl>
            <BudgetGauge total={cart.totalBells} budget={budget} onSave={saveBudget} />
            <Button size="lg" fullWidth disabled={unavailable.length > 0 || cart.itemCount === 0 || paying} onClick={() => void pay()}>
              {paying ? 'Ouverture du paiement…' : `Payer ${formatBells(cart.totalBells)}`}
            </Button>
            <p className="m-0 text-[0.9375rem] text-cacao-500">Paiement sécurisé par Stripe, en mode test.</p>
            {payError && (
              <Alert tone="danger" title="Paiement impossible.">
                {payError}
              </Alert>
            )}
          </aside>
        </div>
      )}
    </div>
  )
}
