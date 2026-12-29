// Activité en direct du back-office (issue #27)
import { ApiError } from './products'

const apiUrl = import.meta.env.VITE_API_URL ?? ''

export type Activity = {
  windowMinutes: number
  includeSimulated: boolean
  events: number
  sessions: number
  villagers: number
  byType: { type: string; count: number }[]
  // Trafic du simulateur sur la même période, compté à part
  simulated: { events: number; sessions: number }
}

export async function fetchActivity(includeSimulated: boolean): Promise<Activity> {
  const res = await fetch(`${apiUrl}/api/admin/activity?simulated=${includeSimulated ? 'include' : 'exclude'}`, { credentials: 'include' })
  const body = await res.json().catch(() => null)
  if (!res.ok) throw new ApiError(res.status, body?.error?.message ?? `Le serveur a répondu avec l'erreur ${res.status}.`, body?.error?.code)
  return body
}
