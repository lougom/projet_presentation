// Un « navigateur » du simulateur : les mêmes appels HTTP que le site, avec son cookie de session,
// et les mêmes événements que client/src/lib/tracker.ts, tous marqués simulated: true.
import { randomUUID } from 'node:crypto'
import type { Stats } from './stats.ts'

type Purpose = 'personalization' | 'analytics'

// Finalité de chaque événement (CONTRACT.md, section 4), comme le tracker du site
const PURPOSES: Record<string, Purpose> = {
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
}

const BATCH_SIZE = 20

export class SimulatedBrowser {
  private cookie = ''
  private queue: object[] = []
  readonly sessionId = randomUUID()
  consents = { personalization: false, analytics: false }

  private readonly siteUrl: string
  readonly villagerId: string
  private readonly stats: Stats

  constructor(siteUrl: string, villagerId: string, stats: Stats) {
    this.siteUrl = siteUrl
    this.villagerId = villagerId
    this.stats = stats
  }

  async api<T = unknown>(method: string, path: string, body?: unknown): Promise<{ status: number; data: T | null }> {
    const started = performance.now()
    try {
      const response = await fetch(`${this.siteUrl}${path}`, {
        method,
        headers: {
          ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
          ...(this.cookie ? { Cookie: this.cookie } : {}),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      })
      const setCookie = response.headers.get('set-cookie')
      if (setCookie) this.cookie = setCookie.split(';')[0]
      const data = response.status === 204 ? null : ((await response.json().catch(() => null)) as T | null)
      this.stats.request(performance.now() - started, response.status)
      return { status: response.status, data }
    } catch {
      this.stats.request(performance.now() - started, 0)
      return { status: 0, data: null }
    }
  }

  /** Comme le site : un événement ne part que si le villageois a accepté sa finalité */
  track(type: string, payload: Record<string, unknown>) {
    const purpose = PURPOSES[type]
    if (!this.consents[purpose]) return
    this.queue.push({
      id: randomUUID(),
      type,
      purpose,
      occurredAt: new Date().toISOString(),
      villagerId: this.villagerId,
      sessionId: this.sessionId,
      simulated: true,
      payload,
    })
    if (this.queue.length >= BATCH_SIZE) void this.flush()
  }

  async flush() {
    if (this.queue.length === 0) return
    const events = this.queue.splice(0)
    const { status, data } = await this.api<{ accepted: number; rejected: { reason: string }[] }>('POST', '/api/events', { events })
    if (status === 202 && data) this.stats.events(data.accepted, data.rejected.length)
    else this.stats.events(0, events.length)
  }
}
