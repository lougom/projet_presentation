// Page de recherche : résultats, filtres, tri, ordre personnalisé par la reco, comparaison.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useSearchParams } from 'react-router'
import { fetchProduct, PAGE_SIZE, searchProducts } from '../api/products'
import { ProductCard } from '../components/product/ProductCard'
import { CompareTray } from '../components/search/CompareTray'
import { SearchFilters } from '../components/search/SearchFilters'
import { Alert } from '../components/ui/Alert'
import { Button } from '../components/ui/Button'
import { Pagination } from '../components/ui/Pagination'
import { Ribbon } from '../components/ui/Ribbon'
import { useCart } from '../lib/cart'
import { track } from '../lib/tracker'
import { activeFilterCount, MAX_COMPARED, readSearch, type SearchState, toProductQuery, writeSearch } from '../lib/search'
import type { ProductPage } from '../types'

type Result = { key: string; data: ProductPage } | { key: string; error: string }

const FILTER_KEYS: (keyof SearchState)[] = ['rayon', 'diets', 'excludeAllergens', 'nutriscore', 'maxPrice']

const resultCount = (total: number, q: string) =>
  `${total} ${total > 1 ? 'résultats' : 'résultat'}${q ? ` pour « ${q} »` : ''}`

export function SearchPage() {
  const { add } = useCart()
  const [params, setParams] = useSearchParams()
  const search = useMemo(() => readSearch(params), [params])
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<Result | null>(null)
  // Noms des produits cochés « Comparer », pour la barre du bas, même quand ils ne sont pas sur la page affichée.
  const [names, setNames] = useState<Record<string, string>>({})
  // Filtres ouverts d'office sur grand écran, repliés sur téléphone pour laisser les résultats en haut.
  const [filtersOpen] = useState(() => window.matchMedia('(min-width: 64rem)').matches)
  const titleRef = useRef<HTMLHeadingElement>(null)

  const { compare } = search
  const queryKey = writeSearch({ ...search, compare: [] }).toString()
  const productQuery = useMemo(() => toProductQuery(readSearch(new URLSearchParams(queryKey))), [queryKey])
  const key = `${queryKey}:${attempt}`
  const previousPage = useRef(search.page)

  useEffect(() => {
    document.title = search.q ? `« ${search.q} » · Recherche · Flowshopper` : 'Recherche · Flowshopper'
  }, [search.q])

  useEffect(() => {
    let cancelled = false
    searchProducts(productQuery)
      .then((data) => {
        if (cancelled) return
        setResult({ key, data })
        setNames((known) => ({ ...known, ...Object.fromEntries(data.items.map((p) => [p.id, p.name])) }))
      })
      .catch((error: Error) => !cancelled && setResult({ key, error: error.message }))
    return () => {
      cancelled = true
    }
  }, [key, productQuery])

  useEffect(() => {
    // Produits cochés venus d'un lien partagé : on va chercher leur nom.
    for (const id of compare.filter((id) => !names[id])) {
      fetchProduct(id)
        .then((p) => setNames((known) => ({ ...known, [p.id]: p.name })))
        .catch(() => setNames((known) => ({ ...known, [id]: id })))
    }
  }, [compare, names])

  // search_performed (contrat, section 4) : une fois par recherche validée, pas à chaque filtre ni à chaque page.
  const trackedQuery = useRef('')
  const totalForQuery = result?.key === key && 'data' in result ? result.data.total : null
  const reorderedForQuery = result?.key === key && 'data' in result ? result.data.personalOrder : undefined
  useEffect(() => {
    if (!search.q || totalForQuery === null || trackedQuery.current === search.q) return
    trackedQuery.current = search.q
    track('search_performed', { query: search.q, resultCount: totalForQuery, reordered: reorderedForQuery === 'on' })
  }, [search.q, totalForQuery, reorderedForQuery])

  useEffect(() => {
    // Changement de page seulement : on repart du haut, focus sur le titre. Un changement de filtre ne déplace pas le focus.
    if (previousPage.current === search.page) return
    previousPage.current = search.page
    window.scrollTo({ top: 0 })
    titleRef.current?.focus()
  }, [search.page])

  // Un filtre changé ramène à la première page ; cocher « Comparer » ne touche ni à la page ni à l'historique.
  function update(changes: Partial<SearchState>, replace = false) {
    const resetsPage = Object.keys(changes).some((k) => k !== 'page' && k !== 'compare')
    // Usage des filtres (issue #26) : rayon, régime, allergènes, Nutri-Score, prix
    if (Object.keys(changes).some((k) => FILTER_KEYS.includes(k as keyof SearchState))) track('feature_used', { name: 'filters' })
    setParams(writeSearch({ ...search, ...(resetsPage && { page: 1 }), ...changes }), { replace })
  }

  const current = result?.key === key ? result : null
  const data = current && 'data' in current ? current.data : null
  const pageCount = data ? Math.ceil(data.total / PAGE_SIZE) : 0
  const filters = activeFilterCount(search)

  if (data && pageCount > 0 && search.page > pageCount) {
    return <Navigate to={`/recherche?${writeSearch({ ...search, page: pageCount })}`} replace />
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col items-center gap-2.5 text-center">
        <Ribbon>
          <h1 ref={titleRef} tabIndex={-1} className="m-0 text-3xl font-bold focus:outline-none sm:text-4xl">
            Recherche
          </h1>
        </Ribbon>
        <p role="status" className="m-0 min-h-8 rounded-full bg-cacao-500 px-4 py-0.5 font-bold text-white empty:invisible">
          {data ? resultCount(data.total, search.q) : current ? '' : 'Recherche en cours…'}
        </p>
      </div>

      <div className="flex flex-wrap items-start gap-8">
        <details open={filtersOpen} className="w-full rounded-card bg-papier p-5 shadow-plat lg:w-72 lg:shrink-0">
          <summary className="min-h-11 cursor-pointer text-lg font-extrabold">
            Filtres{filters > 0 && ` (${filters})`}
          </summary>
          <div className="mt-3">
            <SearchFilters
              key={search.maxPrice}
              state={search}
              onChange={update}
              onReset={() => update({ rayon: '', diets: [], excludeAllergens: [], nutriscore: '', maxPrice: '' })}
            />
          </div>
        </details>

        <div className="flex min-w-0 flex-[999_1_30rem] flex-col gap-6">
          <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-2">
            {/* Issue #25 : discret, et l'ordre standard à un clic */}
            {data?.personalOrder && (
              <p className="m-0 mr-auto flex flex-wrap items-center gap-x-2 rounded-full border-2 border-moutarde-300 bg-moutarde-50 px-4 py-0.5 text-[1rem] text-cacao-900 shadow-plat">
                <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0 fill-current">
                  <path d="M12 2l2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4z" />
                </svg>
                {data.personalOrder === 'on' ? 'Vos produits habituels passent en premier.' : 'Ordre standard.'}
                <button
                  type="button"
                  onClick={() => update({ standardOrder: data.personalOrder === 'on' })}
                  className="min-h-11 cursor-pointer bg-transparent p-0 font-bold text-cacao-900 underline underline-offset-2"
                >
                  {data.personalOrder === 'on' ? "Voir l'ordre standard" : 'Remettre mes produits en premier'}
                </button>
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="tri" className="font-bold">
                Trier par
              </label>
              <select
                id="tri"
                value={search.sort}
                onChange={(e) => update({ sort: e.target.value as SearchState['sort'] })}
                className="min-h-12 rounded-field border-2 border-sable-500 bg-white px-3 text-cacao-900"
              >
                <option value="">Ordre du catalogue</option>
                <option value="price">Prix croissant</option>
                <option value="-price">Prix décroissant</option>
              </select>
            </div>
          </div>

          {current && 'error' in current && (
            <Alert tone="danger" title="La recherche n'a pas pu aboutir.">
              <p className="mt-1 mb-3">{current.error}</p>
              <Button variant="secondary" onClick={() => setAttempt((n) => n + 1)}>
                Réessayer
              </Button>
            </Alert>
          )}

          {!current && (
            <ul aria-hidden="true" className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(9rem,100%),1fr))] gap-3 md:grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] md:gap-5 p-0">
              {Array.from({ length: 6 }, (_, i) => (
                <li key={i} className="h-90 animate-pulse rounded-card bg-papier shadow-plat" />
              ))}
            </ul>
          )}

          {data && data.total === 0 && (
            <div className="flex flex-col items-start gap-3 rounded-card bg-papier p-6 shadow-plat">
              <h2 className="m-0 font-sans text-xl font-extrabold">Aucun produit ne correspond.</h2>
              <p className="m-0 text-cacao-500">Essayez un autre mot, ou retirez des filtres.</p>
              {filters > 0 && (
                <Button variant="secondary" onClick={() => update({ rayon: '', diets: [], excludeAllergens: [], nutriscore: '', maxPrice: '' })}>
                  Effacer les filtres
                </Button>
              )}
            </div>
          )}

          {data && data.total > 0 && (
            <>
              <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(9rem,100%),1fr))] gap-3 md:grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] md:gap-5 p-0">
                {data.items.map((product, index) => {
                  const compared = compare.includes(product.id)
                  const position = (search.page - 1) * PAGE_SIZE + index + 1
                  return (
                    <li key={product.id} className="flex [&>article]:flex-1">
                      <ProductCard
                        product={product}
                        href={`/produits/${product.id}`}
                        onAdd={(p) => void add(p)}
                        linkState={{ source: 'search' }}
                        onOpen={() => search.q && track('search_result_clicked', { query: search.q, productId: product.id, position })}
                        compared={compared}
                        compareDisabled={!compared && compare.length >= MAX_COMPARED}
                        onToggleCompare={(p, on) =>
                          update({ compare: on ? [...compare, p.id] : compare.filter((id) => id !== p.id) }, true)
                        }
                      />
                    </li>
                  )
                })}
              </ul>
              <Pagination page={search.page} pageCount={pageCount} hrefFor={(p) => `/recherche?${writeSearch({ ...search, page: p })}`} />
            </>
          )}

          <CompareTray
            products={compare.map((id) => ({ id, name: names[id] ?? 'Chargement…' }))}
            onRemove={(id) => update({ compare: compare.filter((c) => c !== id) }, true)}
            onClear={() => update({ compare: [] }, true)}
          />
        </div>
      </div>
    </div>
  )
}
