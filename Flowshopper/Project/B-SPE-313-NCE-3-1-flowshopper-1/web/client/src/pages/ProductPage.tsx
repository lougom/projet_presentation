// Fiche produit : prix, contenance, Nutri-Score, allergènes, nutrition, similaires et remplacements.
import { useEffect, useRef, useState, type RefObject } from 'react'
import { Link, useParams } from 'react-router'
import { ApiError, fetchProduct } from '../api/products'
import { ProductImage } from '../components/product/ProductImage'
import { Suggestions } from '../components/product/Suggestions'
import { Alert } from '../components/ui/Alert'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { NutriScoreBadge } from '../components/ui/NutriScoreBadge'
import { QuantityStepper } from '../components/ui/QuantityStepper'
import { StockStatus } from '../components/ui/StockStatus'
import { declaredAllergensIn, formatAllergenList, formatAllergens, formatBells, formatLabel, formatNutrient, formatSize, formatUnitPrice, isEdible, nutritionBasis } from '../lib/format'
import { useVillager } from '../lib/auth'
import { useCart } from '../lib/cart'
import { rayonByName } from '../lib/rayons'
import { useLiveStock } from '../lib/liveStock'
import { useTrackProductView } from '../lib/tracking'
import type { Nutrition, ProductDetail } from '../types'

type Result = { key: string; product: ProductDetail } | { key: string; error: ApiError | Error }

const nutrients: { key: keyof Nutrition; label: string; unit: 'g' | 'kcal'; sub?: boolean }[] = [
  { key: 'energyKcal', label: 'Énergie', unit: 'kcal' },
  { key: 'fatG', label: 'Matières grasses', unit: 'g' },
  { key: 'saturatedFatG', label: 'dont acides gras saturés', unit: 'g', sub: true },
  { key: 'sugarsG', label: 'Sucres', unit: 'g' },
  { key: 'saltG', label: 'Sel', unit: 'g' },
  { key: 'proteinG', label: 'Protéines', unit: 'g' },
  { key: 'fiberG', label: 'Fibres', unit: 'g' },
]

export function ProductPage() {
  const { id = '' } = useParams()
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<Result | null>(null)
  const key = `${id}:${attempt}`
  const titleRef = useRef<HTMLHeadingElement>(null)
  const previousId = useRef(id)

  useEffect(() => {
    let cancelled = false
    fetchProduct(id)
      .then((product) => !cancelled && setResult({ key, product }))
      .catch((error: Error) => !cancelled && setResult({ key, error }))
    return () => {
      cancelled = true
    }
  }, [id, key])

  useEffect(() => {
    // Passage d'une fiche à une autre : on repart du haut, focus sur le nom du produit.
    if (previousId.current === id) return
    previousId.current = id
    window.scrollTo({ top: 0 })
    titleRef.current?.focus()
  }, [id])

  const current = result?.key === key ? result : null
  const product = current && 'product' in current ? current.product : null
  useTrackProductView(product?.id) // événement product_viewed (issue #7)
  const liveStock = useLiveStock(product?.id, product?.name) // stock en direct (issue #8)

  useEffect(() => {
    if (product) document.title = `${product.name} · Flowshopper`
  }, [product])

  if (current && 'error' in current) {
    const notFound = current.error instanceof ApiError && current.error.status === 404
    return (
      <div className="flex flex-col items-start gap-4">
        <h1 className="m-0 text-4xl font-bold">{notFound ? 'Ce produit est introuvable' : "La fiche n'a pas pu être chargée."}</h1>
        {notFound ? (
          <p className="m-0 text-cacao-500">Il a peut-être été retiré du catalogue.</p>
        ) : (
          <Alert tone="danger" title="Erreur du serveur.">
            {current.error.message}
          </Alert>
        )}
        <div className="flex flex-wrap gap-3">
          {!notFound && (
            <Button variant="secondary" onClick={() => setAttempt((n) => n + 1)}>
              Réessayer
            </Button>
          )}
          <Link
            to="/catalogue"
            className="inline-flex min-h-12 items-center rounded-full bg-terracotta-500 px-6 font-bold text-white no-underline shadow-bouton hover:bg-terracotta-700 hover:text-white"
          >
            Voir le catalogue
          </Link>
        </div>
      </div>
    )
  }

  if (!product) {
    return (
      <div aria-hidden="true" className="flex flex-wrap gap-8">
        <div className="aspect-square w-full max-w-110 animate-pulse rounded-card bg-papier shadow-plat" />
        <div className="h-110 min-w-0 flex-[999_1_26rem] animate-pulse rounded-card bg-papier shadow-plat" />
        <p role="status" className="sr-only">
          Chargement de la fiche produit…
        </p>
      </div>
    )
  }

  return <ProductDetailView product={liveStock === undefined ? product : { ...product, stock: liveStock }} titleRef={titleRef} />
}

function ProductDetailView({ product, titleRef }: { product: ProductDetail; titleRef: RefObject<HTMLHeadingElement | null> }) {
  const [quantity, setQuantity] = useState(1)
  const { add } = useCart()
  const rayon = rayonByName(product.category)
  const food = isEdible(product) || product.nutrition !== null
  const outOfStock = product.stock <= 0
  const villager = useVillager()
  // Allergènes que le villageois a déclarés et que ce produit contient (ou peut contenir s'ils ne sont pas renseignés)
  const risk = food ? declaredAllergensIn(product.allergens, villager?.declaredAllergens ?? []) : []
  const risky = risk === 'unknown' || risk.length > 0
  // En rupture ou à risque : on propose de le remplacer plutôt que des produits proches
  const replace = outOfStock || risky

  return (
    <div className="flex flex-col gap-8">
      <nav aria-label="Fil d'Ariane" className="text-[1rem]">
        <ol className="m-0 flex list-none flex-wrap items-center gap-2 p-0">
          <li>
            <Link to="/catalogue">Catalogue</Link>
          </li>
          {rayon && (
            <li className="flex items-center gap-2">
              <span aria-hidden="true" className="text-cacao-500">›</span>
              <Link to={`/catalogue?rayon=${encodeURIComponent(rayon.key)}`}>{rayon.name}</Link>
            </li>
          )}
          <li className="flex items-center gap-2">
            <span aria-hidden="true" className="text-cacao-500">›</span>
            <span aria-current="page" className="text-cacao-500">{product.name}</span>
          </li>
        </ol>
      </nav>

      <div className="flex flex-wrap items-start gap-8">
        <ProductImage category={product.category} className="aspect-[4/3] w-full max-w-110 shadow-plat sm:aspect-square" />

        <div className="flex min-w-0 flex-[999_1_26rem] flex-col gap-5 rounded-card bg-papier p-6 shadow-plat">
          <div>
            <p className="m-0 font-bold text-cacao-500">{product.brand}</p>
            <h1 ref={titleRef} tabIndex={-1} className="m-0 text-[2.125rem] leading-tight font-bold focus:outline-none">
              {product.name}
            </h1>
            {product.originalName !== product.name && (
              <p lang="en" className="mt-1 mb-0 text-[1rem] text-cacao-500">
                {product.originalName}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4 border-b-2 border-dashed border-sable-300 pb-4">
            <p className="m-0">
              <strong className="text-[2rem]">{formatBells(product.price)}</strong>{' '}
              <span className="text-cacao-500">
                · {formatSize(product.size, product.unit)} · soit {formatUnitPrice(product)}
              </span>
            </p>
            {food && <NutriScoreBadge score={product.nutriscore} size="md" withLabel />}
          </div>

          {product.labels.length > 0 && (
            <ul aria-label="Labels" className="m-0 flex list-none flex-wrap gap-2 p-0">
              {product.labels.map((label) => (
                <li key={label}>
                  <Badge>{formatLabel(label)}</Badge>
                </li>
              ))}
            </ul>
          )}

          {risky ? (
            <Alert
              tone="danger"
              title={
                risk === 'unknown'
                  ? 'Allergènes non renseignés : ce produit peut contenir ce que vous avez déclaré.'
                  : `Contient ${formatAllergenList(risk)}, que vous avez déclaré.`
              }
            >
              Les remplacements proposés plus bas n'en contiennent pas.
            </Alert>
          ) : (
            food && <AllergenNotice allergens={product.allergens} />
          )}

          <StockStatus stock={product.stock} />

          <div className="flex flex-wrap items-center gap-3">
            {!outOfStock && (
              <QuantityStepper value={quantity} onChange={setQuantity} itemName={product.name} max={product.stock} />
            )}
            <Button size="lg" className="flex-[1_1_14rem]" disabled={outOfStock} onClick={() => void add(product, quantity)}>
              {outOfStock ? 'En rupture' : 'Ajouter au panier'}
            </Button>
          </div>

          <details open className="border-t-2 border-dashed border-sable-300 pt-4">
            <summary className="min-h-11 cursor-pointer font-extrabold">Description</summary>
            <p lang="en" className="mt-2 mb-0 text-cacao-500">
              {product.description}
            </p>
          </details>

          {product.nutrition && (
            <details open className="border-t-2 border-dashed border-sable-300 pt-4">
              <summary className="min-h-11 cursor-pointer font-extrabold">
                Valeurs nutritionnelles pour {nutritionBasis(product.unit)}
              </summary>
              <table className="mt-2 w-full max-w-md border-collapse text-[1.0625rem]">
                <caption className="sr-only">Valeurs nutritionnelles pour {nutritionBasis(product.unit)}</caption>
                <tbody>
                  {nutrients.map(({ key, label, unit, sub }) => (
                    <tr key={key} className="border-b border-sable-200 last:border-0">
                      <th scope="row" className={`py-1.5 text-left font-semibold ${sub ? 'pl-4 font-normal' : ''}`}>
                        {label}
                      </th>
                      <td className="py-1.5 text-right">{formatNutrient(product.nutrition![key], unit)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          )}
        </div>
      </div>

      {/* Recalculées à chaque produit ; la zone disparaît si la reco ne répond pas (issue #16) */}
      <Suggestions
        feature="similar"
        productId={product.id}
        purpose={replace ? 'replace' : undefined}
        title={replace ? 'Remplacer par…' : 'Vous aimerez aussi…'}
      />
    </div>
  )
}

// Allergènes toujours écrits en toutes lettres, avec une icône : jamais la couleur seule.
function AllergenNotice({ allergens }: { allergens: string[] | null }) {
  if (allergens === null) {
    return (
      <Alert tone="warning" title="Allergènes non renseignés.">
        Le fabricant ne les a pas indiqués : ce produit n'est pas garanti sans allergène.
      </Alert>
    )
  }
  if (allergens.length === 0) {
    return <Alert tone="success" title="Aucun allergène déclaré par le fabricant." />
  }
  return <Alert tone="warning" title={`${formatAllergens(allergens)}.`} />
}
