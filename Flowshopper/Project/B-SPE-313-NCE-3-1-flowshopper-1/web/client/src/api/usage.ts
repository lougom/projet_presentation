// Recommandations et usage de la boutique (issue #26)
import { ApiError } from './products'

const apiUrl = import.meta.env.VITE_API_URL ?? ''

export type Period = '24h' | '7j' | '30j'

export type RecommendationUsage = { feature: string; lists: number; shown: number; clicked: number; added: number; dismissed: number }
export type ShopFeatureUsage = { name: string; uses: number; villagers: number; discovered: number }
export type Usage = { period: Period; includeSimulated: boolean; recommendations: RecommendationUsage[]; features: ShopFeatureUsage[] }

export async function fetchUsage(period: Period, includeSimulated: boolean): Promise<Usage> {
  const res = await fetch(`${apiUrl}/api/admin/usage?period=${period}&simulated=${includeSimulated ? 'include' : 'exclude'}`, {
    credentials: 'include',
  })
  const body = await res.json().catch(() => null)
  if (!res.ok) throw new ApiError(res.status, body?.error?.message ?? `Le serveur a répondu avec l'erreur ${res.status}.`, body?.error?.code)
  return body
}
