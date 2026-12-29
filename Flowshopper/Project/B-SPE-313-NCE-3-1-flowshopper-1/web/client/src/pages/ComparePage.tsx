// Page de comparaison de 2 ou 3 produits côte à côte (#11).
import { useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { fetchProduct } from '../api/products'
import { Alert } from '../components/ui/Alert'
import { NutriScoreBadge } from '../components/ui/NutriScoreBadge'
import { Ribbon } from '../components/ui/Ribbon'
import { StockStatus } from '../components/ui/StockStatus'
import { formatAllergens, formatBells, formatLabel, formatNutrient, formatSize, formatUnitPrice, isEdible } from '../lib/format'
import { MAX_COMPARED } from '../lib/search'
import type { ProductDetail } from '../types'

type Result = { key: string; products: ProductDetail[] } | { key: string; error: string }

// Une ligne du tableau : un libellé et la valeur de chaque produit.
type Row = { label: string; value: (product: ProductDetail) => ReactNode }

const food = (product: ProductDetail) => isEdible(product) || product.nutrition !== null

const rows: Row[] = [
  { label: 'Prix', value: (p) => <strong className="text-xl">{formatBells(p.price)}</strong> },
  { label: 'Contenance', value: (p) => formatSize(p.size, p.unit) },
  { label: 'Prix unitaire', value: (p) => formatUnitPrice(p) },
  { label: 'Nutri-Score', value: (p) => (food(p) ? <NutriScoreBadge score={p.nutriscore} size="md" withLabel /> : 'Sans objet') },
  { label: 'Labels', value: (p) => p.labels.map(formatLabel).join(', ') || 'Aucun' },
  { label: 'Allergènes', value: (p) => (food(p) ? formatAllergens(p.allergens) : 'Sans objet') },
  { label: 'Énergie (100 g ou 100 ml)', value: (p) => (p.nutrition ? formatNutrient(p.nutrition.energyKcal, 'kcal') : 'Sans objet') },
  { label: 'Sucres', value: (p) => (p.nutrition ? formatNutrient(p.nutrition.sugarsG, 'g') : 'Sans objet') },
  { label: 'Sel', value: (p) => (p.nutrition ? formatNutrient(p.nutrition.saltG, 'g') : 'Sans objet') },
  { label: 'Stock', value: (p) => <StockStatus stock={p.stock} /> },
]

export function ComparePage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const ids = (params.get('ids') ?? '').split(',').filter((id) => /^FS-\d{4}$/.test(id)).slice(0, MAX_COMPARED)
  const key = ids.join(',')
  const [result, setResult] = useState<Result | null>(null)

  useEffect(() => {
    document.title = 'Comparaison · Flowshopper'
  }, [])

  useEffect(() => {
    if (!key) return
    let cancelled = false
    Promise.all(key.split(',').map(fetchProduct))
      .then((products) => !cancelled && setResult({ key, products }))
      .catch((error: Error) => !cancelled && setResult({ key, error: error.message }))
    return () => {
      cancelled = true
    }
  }, [key])

  const current = result?.key === key ? result : null
  const products = current && 'products' in current ? current.products : null
  // Le sujet le rappelle : un prix au kilo et un prix à la pièce ne se comparent pas.
  const mixedBases = products ? new Set(products.map((p) => p.unitBasis)).size > 1 : false

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col items-center gap-2.5 text-center">
        <Ribbon>
          <h1 className="m-0 text-3xl font-bold sm:text-4xl">Comparaison</h1>
        </Ribbon>
      </div>

      <button
        type="button"
        // Retour à la recherche avec ses filtres ; arrivé par un lien direct, on ouvre une recherche vide.
        onClick={() => ((window.history.state?.idx ?? 0) > 0 ? navigate(-1) : navigate('/recherche'))}
        className="min-h-11 cursor-pointer self-start bg-transparent p-0 font-bold text-terracotta-500 underline hover:text-terracotta-700"
      >
        ‹ Retour à la recherche
      </button>

      {ids.length < 2 && (
        <Alert tone="warning" title="Choisissez au moins deux produits.">
          Cochez « Comparer » sur 2 ou 3 produits depuis la <Link to="/recherche">recherche</Link>.
        </Alert>
      )}

      {current && 'error' in current && (
        <Alert tone="danger" title="La comparaison n'a pas pu être chargée.">
          {current.error}
        </Alert>
      )}

      {ids.length >= 2 && !current && (
        <p role="status" className="m-0">
          Chargement de la comparaison…
        </p>
      )}

      {products && (
        <>
          {mixedBases && (
            <Alert tone="warning" title="Prix unitaires sur des bases différentes.">
              Un prix au kilo, au litre ou à la pièce ne se compare pas directement.
            </Alert>
          )}
          {/* Le tableau défile horizontalement sur téléphone, la première colonne reste lisible. */}
          <div tabIndex={0} role="region" aria-label="Tableau des produits comparés" className="overflow-x-auto rounded-card bg-papier shadow-plat">
            <table className="w-full min-w-[36rem] border-collapse text-left">
              <caption className="sr-only">Comparaison de {products.length} produits</caption>
              <thead>
                <tr>
                  <td className="w-44 p-4" />
                  {products.map((p) => (
                    <th key={p.id} scope="col" className="p-4 align-top">
                      <span className="block text-[0.9375rem] font-bold text-cacao-500">{p.brand}</span>
                      <Link to={`/produits/${p.id}`} className="font-sans text-lg leading-snug font-extrabold text-cacao-900">
                        {p.name}
                      </Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.label} className="border-t border-sable-300">
                    <th scope="row" className="p-4 align-top font-bold">
                      {row.label}
                    </th>
                    {products.map((p) => (
                      <td key={p.id} className="p-4 align-top">
                        {row.value(p)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
