// Liste de suggestions d'une feature de la reco : chargement, raison, Ignorer, Ajouter, repli et événements de suivi.
import { useEffect, useId, useRef, useState } from 'react'
import { type SuggestionQuery, dismissSuggestion, fetchSuggestions } from '../../api/recommendations'
import { useVillager } from '../../lib/auth'
import { announce } from '../../lib/announcer'
import { useCart } from '../../lib/cart'
import { isCollapsed, setCollapsed } from '../../lib/collapsedLists'
import { useChannel } from '../../lib/realtime'
import { track } from '../../lib/tracker'
import { cx } from '../../lib/cx'
import type { Suggestion, SuggestionList } from '../../types'
import { useDisplay } from '../../lib/display'
import { Button } from '../ui/Button'
import { ChevronDownIcon } from '../ui/icons'
import { SuggestionCard } from './SuggestionCard'

type SuggestionsProps = SuggestionQuery & {
  title: string
  className?: string
  // Bouton « Tout ajouter au panier » (« N'oubliez pas… », issue #15)
  addAll?: boolean
  // Produits déjà montrés par les listes du dessus : ils ne se répètent pas ici
  exclude?: string[]
  // Produits réellement affichés, pour que les listes du dessous les écartent
  onShown?: (productIds: string[]) => void
}

// Avec des produits à écarter, on en demande davantage pour garder une liste pleine
const MAX_FETCH = 20

// Zone de suggestions (issue #14). Si la reco est absente, lente ou sans proposition, la zone n'apparaît pas
// et la page continue normalement. Chaque carte montre sa raison et peut être ignorée.
export function Suggestions({ feature: list, k: requested, productId, purpose, title, className, addAll, exclude, onShown }: SuggestionsProps) {
  // Sans nombre demandé : celui du villageois (« moins de suggestions », issue #28)
  const { suggestionCount } = useDisplay()
  const k = requested ?? suggestionCount
  const fetchK = exclude ? Math.min(MAX_FETCH, k * 4) : k
  const villager = useVillager()
  const { add, notify } = useCart()
  const villagerId = villager?.id ?? null
  // Chaque chargement a sa clé (comme le catalogue) : une réponse arrivée trop tard n'est pas affichée.
  // Rechargée à la connexion ou à la déconnexion, car les suggestions dépendent du villageois.
  const key = [list, fetchK, productId, purpose, villagerId].join(':')
  const [result, setResult] = useState<{ key: string; data: SuggestionList } | null>(null)
  const [dismissed, setDismissed] = useState<{ key: string; ids: string[] }>({ key, ids: [] })
  const headingId = useId()
  const contentId = useId()
  // Liste repliable avec la flèche du titre : le choix est gardé dans ce navigateur
  const [open, setOpen] = useState(() => !isCollapsed(list))
  const headingRef = useRef<HTMLHeadingElement>(null)
  const sectionRef = useRef<HTMLElement>(null)
  const cardRefs = useRef(new Map<string, HTMLLIElement>())

  // Rechargement demandé par le temps réel : la liste affichée reste en place jusqu'à la nouvelle réponse
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    let cancelled = false
    fetchSuggestions({ feature: list, k: fetchK, productId, purpose }).then((data) => {
      if (cancelled) return
      // Si la carte qui avait le focus disparaît, le focus revient au titre de la zone au lieu de se perdre
      const focused = document.activeElement
      const lost = [...cardRefs.current].find(([, li]) => li.contains(focused))?.[0]
      setResult({ key, data })
      if (lost && !data.items.some((s) => s.product.id === lost)) requestAnimationFrame(() => headingRef.current?.focus())
    })
    return () => {
      cancelled = true
    }
  }, [list, fetchK, productId, purpose, key, refresh])

  const data = result?.key === key ? result.data : null
  const hidden = dismissed.key === key ? dismissed.ids : []
  const excluded = new Set(exclude)
  const candidates = data?.items.filter((s) => !excluded.has(s.product.id)) ?? []
  const items = candidates.filter((s) => !hidden.includes(s.product.id)).slice(0, k)
  const requestId = data?.requestId ?? null
  // Feature du contrat pour les événements et le panier (« usual » compte comme « trending »)
  const feature = data?.feature ?? (list === 'usual' ? 'trending' : list)
  const visible = data !== null && candidates.length > 0

  // Stock en direct (issue #8) : un produit proposé tombe en rupture → la liste est redemandée sans lui.
  // Après une coupure du temps réel, des messages ont pu manquer : on redemande aussi.
  useChannel<{ productId: string; stock: number }>(
    visible ? 'stock' : null,
    ({ data: update }) => {
      if (update.stock > 0) return
      const gone = items.find((s) => s.product.id === update.productId)
      if (!gone) return
      announce(`${gone.product.name} n'est plus en stock, suggestions mises à jour`, 'suggestions', (n) => `${n} suggestions mises à jour`)
      setRefresh((n) => n + 1)
    },
    () => setRefresh((n) => n + 1),
  )
  const shownIds = visible ? items.map((s) => s.product.id).join(',') : ''

  // Rien n'est signalé avant la réponse : « pas encore chargée » ne se confond pas avec « liste vide »
  const loaded = data !== null
  useEffect(() => {
    if (loaded) onShown?.(shownIds ? shownIds.split(',') : [])
  }, [loaded, shownIds, onShown])

  // recommendation_shown : une fois par réponse, quand la moitié de la zone reste visible 1 seconde.
  // Sur téléphone la zone est plus haute que l'écran : il suffit alors qu'elle occupe la moitié de l'écran.
  useEffect(() => {
    const section = sectionRef.current
    // Repliée : les suggestions ne sont pas vues, recommendation_shown attend qu'on la déplie
    if (!visible || !open || !section || !requestId) return
    let timer: ReturnType<typeof setTimeout> | undefined
    let counting = false
    const observer = new IntersectionObserver(
      ([entry]) => {
        // Zone masquée ou repliée : hauteur nulle, jamais comptée comme vue
        const seen =
          entry.isIntersecting &&
          entry.boundingClientRect.height > 0 &&
          entry.intersectionRect.height >= Math.min(entry.boundingClientRect.height, window.innerHeight) / 2
        if (seen === counting) return
        counting = seen
        clearTimeout(timer)
        if (!seen) return
        timer = setTimeout(() => {
          track('recommendation_shown', { feature, requestId, productIds: shownIds.split(',') })
          observer.disconnect()
        }, 1000)
      },
      { threshold: Array.from({ length: 21 }, (_, i) => i / 20) },
    )
    observer.observe(section)
    return () => {
      clearTimeout(timer)
      observer.disconnect()
    }
  }, [visible, open, requestId, feature, shownIds])

  if (!visible) return null

  const dismiss = (suggestion: Suggestion, index: number) => {
    const remaining = items.filter((s) => s.product.id !== suggestion.product.id)
    setDismissed({ key, ids: [...hidden, suggestion.product.id] })
    notify(`${suggestion.product.name} ne vous sera plus proposé ici.`)
    // Le focus passe à la carte suivante (ou au titre s'il n'en reste plus) au lieu de se perdre
    const next = (remaining[index] ?? remaining[index - 1])?.product.id
    requestAnimationFrame(() => {
      const card = next ? cardRefs.current.get(next) : undefined
      ;(card?.querySelector('a') ?? headingRef.current)?.focus()
    })
    if (requestId) {
      track('recommendation_dismissed', { feature, requestId, productId: suggestion.product.id })
      track('recommendation_dismissed_stat', { feature, requestId })
    }
    if (villagerId) void dismissSuggestion(list, suggestion.product.id).catch(() => undefined)
  }

  const toggle = () => {
    setOpen(!open)
    setCollapsed(list, open)
  }

  const addToCart = async (suggestion: Suggestion) => {
    const added = await add(suggestion.product, 1, feature, requestId)
    if (added && requestId) track('recommendation_added', { feature, requestId, productId: suggestion.product.id })
  }

  const addEverything = async () => {
    let added = 0
    for (const suggestion of items) {
      if (await add(suggestion.product, 1, feature, requestId)) {
        added += 1
        if (requestId) track('recommendation_added', { feature, requestId, productId: suggestion.product.id })
      }
    }
    if (added > 1) notify(`${added} produits ajoutés au panier.`)
  }

  return (
    // Panneau teinté : les suggestions se distinguent des produits du catalogue autour
    <section
      ref={sectionRef}
      aria-labelledby={headingId}
      className={cx('rounded-card border-2 border-moutarde-300 bg-moutarde-50 p-4 sm:p-6', className)}
    >
      <div className={cx('flex flex-wrap items-center justify-between gap-3', open && 'mb-3')}>
        <h2 id={headingId} ref={headingRef} tabIndex={-1} className="m-0 text-2xl font-bold focus:outline-none">
          {/* Toute la ligne du titre replie ou déplie la liste, comme un volet */}
          <button
            type="button"
            aria-expanded={open}
            aria-controls={contentId}
            onClick={toggle}
            className="-ml-2 inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-field border-0 bg-transparent px-2 text-left font-[inherit] text-[length:inherit] text-cacao-900 hover:bg-moutarde-300/40 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-cacao-900"
          >
            <ChevronDownIcon
              size={26}
              className={cx('shrink-0 transition-transform duration-300 motion-reduce:transition-none', !open && '-rotate-90')}
            />
            {title}
          </button>
        </h2>
        {open && addAll && items.length > 1 && (
          <Button variant="secondary" onClick={() => void addEverything()}>
            Tout ajouter au panier
          </Button>
        )}
      </div>
      {/* Volet : la hauteur passe de 0 à la taille du contenu (grid 0fr → 1fr). Replié, le contenu est inerte :
          ni lu ni atteint au clavier */}
      <div
        id={contentId}
        inert={!open}
        className={cx(
          // visibility suit la hauteur : cachée à la fin du repli, visible dès le début du dépli
          'grid transition-[grid-template-rows,visibility] duration-300 ease-out motion-reduce:transition-none',
          open ? 'visible grid-rows-[1fr]' : 'invisible grid-rows-[0fr]',
        )}
      >
        {/* Marge intérieure (ouvert seulement) : les ombres et le contour de focus des cartes ne sont pas coupés */}
        <div className={cx('min-h-0 overflow-hidden', open && '-m-2 p-2')}>
          {/* auto-fit : 3 suggestions prennent toute la largeur, sans vide à droite (issue #28) */}
          {items.length === 0 ? (
            <p className="m-0 text-cacao-500">Plus de suggestions pour le moment.</p>
          ) : (
            <ul className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(min(9rem,100%),1fr))] gap-3 md:grid-cols-[repeat(auto-fit,minmax(15rem,1fr))] md:gap-5 p-0">
              {items.map((suggestion, index) => (
                <li
                  key={suggestion.product.id}
                  ref={(el) => {
                    if (el) cardRefs.current.set(suggestion.product.id, el)
                    else cardRefs.current.delete(suggestion.product.id)
                  }}
                  className="flex flex-col"
                >
                  <SuggestionCard
                    suggestion={suggestion}
                    onAdd={() => void addToCart(suggestion)}
                    onDismiss={() => dismiss(suggestion, index)}
                    onOpen={() =>
                      requestId &&
                      track('recommendation_clicked', { feature, requestId, productId: suggestion.product.id, position: index + 1 })
                    }
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  )
}
