// « Mes données » (issue #29) : consulter, télécharger, effacer.
import { ApiError } from './products'

const apiUrl = import.meta.env.VITE_API_URL ?? ''

export type MyData = {
  exportedAt: string
  profile: { id: string; displayName: string | null; source: 'history' | 'signup'; createdAt: string; onboardingDone: boolean }
  preferences: { diets: string[]; allergens: string[]; favoriteCategories: string[]; display: Record<string, unknown> }
  consents: { purpose: 'personalization' | 'analytics'; granted: boolean; policyVersion: string; at: string }[]
  cart: { productId: string; quantity: number; addedFrom: string; addedAt: string }[]
  orders: { count: number; last: string | null }
  events: { total: number; shown: number; items: { type: string; purpose: string; occurredAt: string; status: string; payload: Record<string, unknown> }[] }
}

async function call<T>(method: 'GET' | 'DELETE', body?: object): Promise<T> {
  const response = await fetch(`${apiUrl}/api/me/data`, {
    method,
    credentials: 'include',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  const json = await response.json().catch(() => null)
  if (!response.ok) {
    throw new ApiError(response.status, json?.error?.message ?? `Le serveur a répondu avec l'erreur ${response.status}.`, json?.error?.code)
  }
  return json
}

export const fetchMyData = () => call<MyData>('GET')
export const downloadUrl = `${apiUrl}/api/me/data?download=1`
export const eraseMyData = () => call<{ villagerId: string; erased: true; recoConfirmed: boolean }>('DELETE', { confirm: true })
