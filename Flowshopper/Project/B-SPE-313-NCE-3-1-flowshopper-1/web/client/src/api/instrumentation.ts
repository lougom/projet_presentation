// Santé de l'instrumentation (issue #30) : événements reçus par type, acheminement vers la reco, échecs
import { ApiError } from './products'
import type { Period } from './usage'

const apiUrl = import.meta.env.VITE_API_URL ?? ''

export type EventTypeCount = { type: string; kept: number; rejected: number; lastAt: string | null }
export type FailedEvent = { id: string; type: string; attempts: number; lastError: string | null; receivedAt: string; simulated: boolean }
export type Instrumentation = {
  period: Period
  includeSimulated: boolean
  eventTypes: EventTypeCount[]
  pipeline: { accepted: number; sent: number; rejected: number; failed: number; rejectReasons: { reason: string; count: number }[] }
  failed: { total: number; events: FailedEvent[] }
}

async function read<T>(res: Response): Promise<T> {
  const body = await res.json().catch(() => null)
  if (!res.ok) throw new ApiError(res.status, body?.error?.message ?? `Le serveur a répondu avec l'erreur ${res.status}.`, body?.error?.code)
  return body as T
}

export async function fetchInstrumentation(period: Period, includeSimulated: boolean) {
  const params = `period=${period}&simulated=${includeSimulated ? 'include' : 'exclude'}`
  return read<Instrumentation>(await fetch(`${apiUrl}/api/admin/instrumentation?${params}`, { credentials: 'include' }))
}

// Gérant seulement : les événements en échec repartent vers la reco
export async function retryFailedEvents() {
  const res = await fetch(`${apiUrl}/api/admin/instrumentation/retry`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: '{}',
  })
  return read<{ requeued: number; ids: string[] }>(res)
}
