// Back-office : vue d'un villageois sous pseudonyme (#32) et flux de données vers la reco (#33). Gérant seulement.
import { ApiError } from './products'

const apiUrl = import.meta.env.VITE_API_URL ?? ''

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${apiUrl}${path}`, { credentials: 'include' })
  const body = await res.json().catch(() => null)
  if (!res.ok) throw new ApiError(res.status, body?.error?.message ?? `Le serveur a répondu avec l'erreur ${res.status}.`, body?.error?.code)
  return body as T
}

export type VillagerSummary = {
  pseudonym: string
  source: 'history' | 'signup'
  simulated: boolean
  lastActivityAt: string | null
  events: number
  orders: number
}

export type VillagerEvent = {
  type: string
  purpose: 'personalization' | 'analytics'
  status: 'accepted' | 'sent' | 'rejected' | 'failed'
  reason: string | null
  receivedAt: string
  simulated: boolean
  toReco: boolean
  payload: Record<string, unknown>
}

export type VillagerView = {
  pseudonym: string
  source: 'history' | 'signup'
  simulated: boolean
  reco: { profileShared: boolean; historyKnown: boolean; eventsSent: number; eventsPending: number; eventsFailed: number }
  consents: {
    personalization: boolean
    analytics: boolean
    history: { purpose: string; granted: boolean; policyVersion: string; at: string }[]
  }
  preferences: { diets: string[]; allergens: string[]; favoriteCategories: string[] }
  purchases: {
    count: number
    latest: { paidAt: string; source: string; totalBells: number | null; items: { productId: string; name: string; quantity: number }[] }[]
  }
  events: { byStatus: { purpose: string; status: string; count: number }[]; latest: VillagerEvent[] }
}

export const fetchVillagers = (pseudonym?: string) =>
  get<{ items: VillagerSummary[] }>(`/api/admin/villagers${pseudonym ? `?pseudonym=${encodeURIComponent(pseudonym)}` : ''}`)

export const fetchVillagerView = (pseudonym: string) => get<VillagerView>(`/api/admin/villagers/${encodeURIComponent(pseudonym)}`)

export type FlowStatus = 'sent' | 'rejected' | 'failed'
export type FlowEvent = {
  id: string
  type: string
  purpose: string
  pseudonym: string | null
  receivedAt: string
  sentAt: string | null
  reason: string | null
  attempts: number
  lastError: string | null
  simulated: boolean
  fields: string[]
}
export type DataFlow = {
  status: FlowStatus
  includeSimulated: boolean
  last24h: Record<FlowStatus, number>
  events: FlowEvent[]
}

export const fetchDataFlow = (status: FlowStatus, includeSimulated: boolean) =>
  get<DataFlow>(`/api/admin/data-flow?status=${status}&simulated=${includeSimulated ? 'include' : 'exclude'}`)
