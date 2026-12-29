// Envoi des événements au serveur (issue #7, CONTRACT.md section 4), sans jamais ralentir la navigation.
// - file d'attente en mémoire, envoyée par lots : toutes les 5 s ou dès 20 événements (fetch keepalive)
// - onglet caché ou fermé : navigator.sendBeacon, qui part même après la fermeture
// - beacon refusé : lot gardé dans le localStorage et renvoyé au prochain chargement
// - rien n'est mis en file sans le consentement de la finalité de l'événement

const apiUrl = import.meta.env.VITE_API_URL ?? ''
const ENDPOINT = `${apiUrl}/api/events`
const MAX_BATCH = 20
const FLUSH_MS = 5000
const STORAGE_KEY = 'fs_pending_events'

export type Purpose = 'personalization' | 'analytics'

// Finalité de chaque événement (contrat, section 4). order_paid est envoyé par le serveur, pas ici.
const PURPOSES = {
  product_viewed: 'personalization',
  search_performed: 'personalization',
  search_result_clicked: 'personalization',
  cart_item_added: 'personalization',
  cart_item_removed: 'personalization',
  recommendation_dismissed: 'personalization',
  page_viewed: 'analytics',
  recommendation_shown: 'analytics',
  recommendation_clicked: 'analytics',
  recommendation_added: 'analytics',
  recommendation_dismissed_stat: 'analytics',
  feature_used: 'analytics',
} as const satisfies Record<string, Purpose>

export type EventType = keyof typeof PURPOSES

type SiteEvent = {
  id: string
  type: EventType
  purpose: Purpose
  occurredAt: string
  villagerId: string | null
  sessionId: string
  simulated: boolean
  payload: Record<string, unknown>
}

export type TrackingContext = { villagerId: string | null; consents: Record<Purpose, boolean> }

// UUID v4 : crypto.randomUUID n'existe qu'en HTTPS ou sur localhost, d'où la version de secours
function uuid(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const b = crypto.getRandomValues(new Uint8Array(16))
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

// Une visite = un onglet : le même identifiant tant que l'onglet reste ouvert
const sessionId = sessionStorage.getItem('fs_session_id') ?? uuid()
sessionStorage.setItem('fs_session_id', sessionId)

let context: TrackingContext = { villagerId: null, consents: { personalization: false, analytics: false } }
let queue: SiteEvent[] = []
// Événements émis avant de savoir qui est connecté (la page charge plus vite que GET /api/me) :
// gardés en attente, puis triés selon le villageois et ses consentements dès qu'on les connaît
let contextKnown = false
let early: Omit<SiteEvent, 'villagerId'>[] = []

// Ne garde que ce que le contexte actuel autorise (villageois connecté, consentements)
const allowed = (e: SiteEvent) => e.villagerId === context.villagerId && context.consents[e.purpose]

// Appelé par AuthProvider à chaque changement de connexion ou de consentement
export function setTrackingContext(next: TrackingContext) {
  context = next
  // Consentement retiré ou changement de compte : les événements en attente ne partent pas
  queue = queue.filter(allowed)
  if (!contextKnown) {
    contextKnown = true
    queue.push(...early.map((e) => ({ ...e, villagerId: context.villagerId })).filter(allowed))
    early = []
  }
  queue.push(...restorePending())
}

export function track(type: EventType, payload: Record<string, unknown>) {
  const purpose = PURPOSES[type]
  const event = { id: uuid(), type, purpose, occurredAt: new Date().toISOString(), sessionId, simulated: false, payload }
  if (!contextKnown) {
    early.push(event)
    return
  }
  // Rien n'est mis en file sans le consentement de la finalité (visiteur : statistiques seulement, #21)
  if (!context.consents[purpose]) return
  queue.push({ ...event, villagerId: context.villagerId })
  if (queue.length >= MAX_BATCH) void flush()
}

function send(batch: SiteEvent[]) {
  return fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ events: batch }),
    keepalive: true, // la requête continue même si la page se ferme pendant l'envoi
    credentials: 'include', // cookie de session : le serveur vérifie que c'est bien ce villageois
  })
}

// Envoi normal : un lot par appel. En cas d'échec réseau ou serveur (5xx), le lot revient en tête de file.
async function flush() {
  if (!queue.length) return
  const batch = queue.splice(0, MAX_BATCH)
  try {
    const response = await send(batch)
    // 4xx : lot invalide, le renvoyer ne servirait à rien
    if (response.status >= 500) queue.unshift(...batch.filter(allowed))
  } catch {
    queue.unshift(...batch.filter(allowed))
  }
}

// Avant la déconnexion : tout envoyer tant que le cookie de session est encore là
export async function flushNow() {
  while (queue.length) {
    const before = queue.length
    await flush()
    if (queue.length >= before) break // serveur injoignable : on n'insiste pas
  }
}

// Page cachée ou fermée : sendBeacon, qui survit à la fermeture de l'onglet
function flushOnExit() {
  while (queue.length) {
    const batch = queue.splice(0, MAX_BATCH)
    const body = new Blob([JSON.stringify({ events: batch })], { type: 'application/json' })
    if (!navigator.sendBeacon?.(ENDPOINT, body)) {
      savePending([...batch, ...queue])
      queue = []
      return
    }
  }
}

function savePending(events: SiteEvent[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(events.slice(-200)))
  } catch {
    // localStorage plein ou désactivé : tant pis, la navigation continue
  }
}

function restorePending(): SiteEvent[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    localStorage.removeItem(STORAGE_KEY)
    return Array.isArray(saved) ? (saved as SiteEvent[]).filter(allowed) : []
  } catch {
    return []
  }
}

setInterval(() => void flush(), FLUSH_MS)
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') flushOnExit()
})
window.addEventListener('pagehide', flushOnExit)
