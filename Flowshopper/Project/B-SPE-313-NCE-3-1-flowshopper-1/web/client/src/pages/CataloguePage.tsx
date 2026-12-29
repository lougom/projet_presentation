// Page catalogue : rayons, suggestions repliables, tous les produits paginés.
import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { fetchProducts, PAGE_SIZE } from '../api/products'
import { ProductCard } from '../components/product/ProductCard'
import { RayonNav } from '../components/product/RayonNav'
import { Suggestions } from '../components/product/Suggestions'
import { useDistinctLists } from '../lib/distinctLists'
import { Alert } from '../components/ui/Alert'
import { Button } from '../components/ui/Button'
import { Pagination } from '../components/ui/Pagination'
import { Ribbon } from '../components/ui/Ribbon'
import { useAuth } from '../lib/auth'
import { useCart } from '../lib/cart'
import { useDisplay } from '../lib/display'
import { rayonByKey } from '../lib/rayons'
import { suggestionPlan } from '../lib/suggestionPlan'
import type { ProductPage } from '../types'

type Result = { key: string; data: ProductPage } | { key: string; error: string }

type State = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; data: ProductPage }

export function CataloguePage() {
  const { add } = useCart()
  const { state: auth } = useAuth()
  const [searchParams] = useSearchParams()
  // La page vient de l'adresse (?page=3) : on peut partager le lien ou revenir en arrière avec le navigateur.
  const page = Math.max(1, Number(searchParams.get('page')) || 1)
  // Rayon choisi (?rayon=Bakery) ; une valeur inconnue est ignorée et affiche tout le catalogue.
  const rayon = rayonByKey(searchParams.get('rayon'))
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<Result | null>(null)
  // Chaque chargement a sa clé : tant que le résultat reçu ne correspond pas à la clé actuelle, on affiche le chargement.
  const key = `${rayon?.key ?? ''}:${page}:${attempt}`
  const titleRef = useRef<HTMLHeadingElement>(null)
  const view = `${rayon?.key ?? ''}:${page}`
  const previousView = useRef(view)

  useEffect(() => {
    document.title = 'Catalogue · Flowshopper'
  }, [])

  useEffect(() => {
    // Si on change de page avant la réponse, on ignore l'ancienne réponse pour ne pas afficher la mauvaise page.
    let cancelled = false
    fetchProducts(page, rayon?.key)
      .then((data) => !cancelled && setResult({ key, data }))
      .catch((error: Error) => !cancelled && setResult({ key, error: error.message }))
    return () => {
      cancelled = true
    }
  }, [page, rayon, key])

  useEffect(() => {
    // On compare à la page précédente plutôt qu'à un « premier rendu » : en dev, StrictMode lance les effets deux fois.
    if (previousView.current === view) return
    previousView.current = view
    // Après un changement de page, on remonte en haut et on place le focus sur le titre : au clavier ou au lecteur
    // d'écran, on repart du début de la nouvelle page au lieu de rester sur le bouton « Page suivante ».
    window.scrollTo({ top: 0 })
    titleRef.current?.focus()
  }, [view])

  const state: State =
    result?.key !== key
      ? { status: 'loading' }
      : 'data' in result
        ? { status: 'ready', data: result.data }
        : { status: 'error', message: result.error }

  const pageCount = state.status === 'ready' ? Math.ceil(state.data.total / state.data.pageSize) : 0

  // Une adresse comme ?page=999 renvoie vers la dernière page au lieu d'afficher une grille vide.
  const hrefFor = (p: number) => `/catalogue?${rayon ? `rayon=${encodeURIComponent(rayon.key)}&` : ''}page=${p}`

  // Suggestions sur l'accueil du catalogue seulement. « Choisi pour vous » demande le
  // consentement de personnalisation ; sans lui, seulement les produits populaires (issue #19).
  const villager = auth.status === 'signedIn' && auth.me.kind === 'villager' ? auth.me.villager : null
  const personalized = villager?.consents.personalization ?? false
  const showSuggestions = auth.status !== 'loading' && !rayon && page === 1
  // Listes courtes : le nombre choisi dans le profil ou le panneau « Affichage » (issue #28), sinon 4
  const { suggestionCount: count } = useDisplay()
  // Nouveau villageois : cold start d'abord, les autres listes arrivent avec ses commandes (issue #20)
  const plan = suggestionPlan(villager ? villager.orderCount : null, personalized)
  // « N'oubliez pas… » et les habituels sont sur l'écran « Bon retour » (/bon-retour) ; ici, des listes repliables.
  // Dans l'ordre d'affichage : un produit déjà proposé plus haut n'est pas répété plus bas.
  const distinct = useDistinctLists(
    [plan.coldStart && 'cold_start', plan.forYou && 'for_you', 'trending'].filter((list): list is string => Boolean(list)),
  )

  if (state.status === 'ready' && pageCount > 0 && page > pageCount) {
    return <Navigate to={hrefFor(pageCount)} replace />
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col items-center gap-2.5 text-center">
        <Ribbon>
          <h1 ref={titleRef} tabIndex={-1} className="m-0 text-3xl font-bold focus:outline-none sm:text-4xl">
            {rayon ? rayon.name : 'Catalogue'}
          </h1>
        </Ribbon>
        {/* role="status" : le lecteur d'écran annonce le nombre de produits et la page sans déplacer le focus. */}
        <p role="status" className="m-0 min-h-8 rounded-full bg-cacao-500 px-4 py-0.5 font-bold text-white empty:invisible">
          {state.status === 'ready'
            ? `${state.data.total} produits · page ${page} sur ${pageCount}`
            : state.status === 'loading'
              ? 'Chargement des produits…'
              : ''}
        </p>
      </div>

      <RayonNav current={rayon?.key} />

      {showSuggestions && (
        <div className="flex flex-col gap-6">
          {(plan.dontForget || plan.usual) && (
            <div className="flex flex-wrap items-center gap-4 rounded-card bg-papier p-4 shadow-plat sm:p-6">
              <p className="m-0 flex-[1_1_16rem]">Vos produits habituels et ceux à racheter bientôt vous attendent.</p>
              <Link
                to="/bon-retour"
                className="inline-flex min-h-12 items-center rounded-full border-2 border-terracotta-500 bg-white px-6 font-bold text-terracotta-500 no-underline hover:bg-terracotta-50"
              >
                Voir mes habituels
              </Link>
            </div>
          )}
          {plan.coldStart && <Suggestions feature="cold_start" k={count} title="Pour bien commencer" {...distinct('cold_start')} />}
          {plan.forYou && <Suggestions feature="for_you" k={count} title="Choisi pour vous" {...distinct('for_you')} />}
          <Suggestions feature="trending" k={count} title="Populaire sur l'île" {...distinct('trending')} />
        </div>
      )}

      {state.status === 'error' && (
        <div className="flex flex-col items-start gap-3">
          <Alert tone="danger" title="Le catalogue n'a pas pu être chargé.">
            {state.message}
          </Alert>
          <Button variant="secondary" onClick={() => setAttempt((n) => n + 1)}>
            Réessayer
          </Button>
        </div>
      )}

      {state.status === 'loading' && (
        <ul aria-hidden="true" className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(9rem,100%),1fr))] gap-3 md:grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] md:gap-5 p-0">
          {Array.from({ length: Math.min(PAGE_SIZE, 8) }, (_, i) => (
            <li key={i} className="h-90 animate-pulse rounded-card bg-papier shadow-plat" />
          ))}
        </ul>
      )}

      {state.status === 'ready' && (
        <>
          {/* Sous les suggestions, un titre sépare le catalogue complet */}
          {showSuggestions && <h2 className="m-0 -mb-3 text-2xl font-bold">Tous les produits</h2>}
          <ul aria-label="Produits" className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(9rem,100%),1fr))] gap-3 md:grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] md:gap-5 p-0">
            {state.data.items.map((product) => (
              <li key={product.id} className="flex">
                <ProductCard product={product} href={`/produits/${product.id}`} onAdd={(p) => void add(p)} />
              </li>
            ))}
          </ul>
          <Pagination page={page} pageCount={pageCount} hrefFor={hrefFor} />
        </>
      )}
    </div>
  )
}
