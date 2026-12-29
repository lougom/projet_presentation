// Appels du front pour les suggestions : charger une liste et « Ignorer » une suggestion.
import type { RecommendationFeature, SuggestionList, SuggestionListName } from '../types'
import { type ApiProduct, toProduct } from './products'

const apiUrl = import.meta.env.VITE_API_URL ?? ''

type ApiSuggestionList = {
  requestId: string | null
  feature: RecommendationFeature
  items: { product: ApiProduct; reason: string }[]
}

export type SuggestionQuery = {
  feature: SuggestionListName
  k?: number
  productId?: string
  purpose?: 'replace'
}

// La feature du contrat (reprise dans les événements) pour chaque liste
const contractFeature = (list: SuggestionListName): RecommendationFeature => (list === 'usual' ? 'trending' : list)

// Liste vide si la reco ou le serveur ne répond pas : la zone de suggestions disparaît, la page continue.
export async function fetchSuggestions({ feature: list, k, productId, purpose }: SuggestionQuery): Promise<SuggestionList> {
  const feature = contractFeature(list)
  const params = new URLSearchParams({ feature: list })
  if (k) params.set('k', String(k))
  if (productId) params.set('productId', productId)
  if (purpose) params.set('purpose', purpose)
  try {
    const response = await fetch(`${apiUrl}/api/recommendations?${params}`, { credentials: 'include' })
    if (!response.ok) return { requestId: null, feature, items: [] }
    const body: ApiSuggestionList = await response.json()
    return {
      requestId: body.requestId,
      feature,
      items: body.items.map((item) => ({ product: toProduct(item.product), reason: item.reason, feature })),
    }
  } catch {
    return { requestId: null, feature, items: [] }
  }
}

// Le produit ne sera plus proposé à ce villageois dans cette liste
export async function dismissSuggestion(feature: SuggestionListName, productId: string) {
  await fetch(`${apiUrl}/api/me/dismissed-suggestions`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ feature, productId }),
  })
}
