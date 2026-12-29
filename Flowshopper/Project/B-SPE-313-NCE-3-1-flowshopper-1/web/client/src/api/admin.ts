// Actions du back-office (issue #8 : correction du stock).
import { ApiError } from './products'

const apiUrl = import.meta.env.VITE_API_URL ?? ''

export async function updateStock(productId: string, stock: number) {
  const res = await fetch(`${apiUrl}/api/admin/products/${encodeURIComponent(productId)}/stock`, {
    method: 'PUT',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ stock }),
  })
  const body = await res.json().catch(() => null)
  if (!res.ok) throw new ApiError(res.status, body?.error?.message ?? `Le serveur a répondu avec l'erreur ${res.status}.`, body?.error?.code)
  return body as { productId: string; stock: number; available: boolean }
}

export type PendingErasure = { villagerId: string; requestedAt: string; attempts: number; lastError: string | null; nextAttemptAt: string | null }

// Effacements pas encore confirmés par la reco (issue #29)
export async function fetchPendingErasures(): Promise<PendingErasure[]> {
  const res = await fetch(`${apiUrl}/api/admin/erasures`, { credentials: 'include' })
  if (!res.ok) throw new ApiError(res.status, `Le serveur a répondu avec l'erreur ${res.status}.`)
  return ((await res.json()) as { items: PendingErasure[] }).items
}
