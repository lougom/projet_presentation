// Temps réel côté navigateur (issue #8, CONTRACT.md section 7) : une seule connexion WebSocket par onglet,
// partagée par toutes les pages. Reconnexion seule avec backoff, réabonnement, puis relecture de l'état
// par l'API REST (les messages manqués ne sont pas rejoués).
import { useEffect, useRef, useSyncExternalStore } from 'react'

export type Channel = 'stock' | 'orders' | 'suggestions' | 'backoffice.sales' | 'backoffice.stock' | 'backoffice.events'

export type RealtimeMessage<T = Record<string, unknown>> = {
  type: string
  channel: Channel
  seq: number
  sentAt: string
  data: T
}

/** idle : aucune page n'écoute ; connecting : première connexion ; open ; reconnecting : coupure en cours */
export type RealtimeStatus = 'idle' | 'connecting' | 'open' | 'reconnecting'

type Listener = { onMessage: (msg: RealtimeMessage) => void; onResync?: () => void }

const BACKOFF_MIN_MS = 1000
const BACKOFF_MAX_MS = 30_000

// Même origine que la page par défaut (proxy Vite en dev, Express en docker) ; sinon celle de VITE_API_URL
function socketUrl() {
  const base = new URL(import.meta.env.VITE_API_URL || window.location.origin)
  base.protocol = base.protocol === 'https:' ? 'wss:' : 'ws:'
  base.pathname = '/ws'
  return base.toString()
}

class RealtimeClient {
  private socket: WebSocket | null = null
  private listeners = new Map<Channel, Set<Listener>>()
  private lastSeq = new Map<Channel, number>()
  private attempt = 0
  private retryTimer: ReturnType<typeof setTimeout> | undefined
  private openedBefore = false // une connexion a déjà abouti : la suivante est une reconnexion
  private resyncPending = false
  private status: RealtimeStatus = 'idle'
  private statusListeners = new Set<() => void>()

  constructor() {
    // Retour du réseau ou de l'onglet : inutile d'attendre la fin du délai
    window.addEventListener('online', () => this.retryNow())
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') this.retryNow()
    })
  }

  getStatus = () => this.status
  onStatus = (fn: () => void) => {
    this.statusListeners.add(fn)
    return () => this.statusListeners.delete(fn)
  }

  subscribe(channel: Channel, listener: Listener) {
    let set = this.listeners.get(channel)
    if (!set) {
      set = new Set()
      this.listeners.set(channel, set)
      this.send({ type: 'subscribe', channels: [channel] })
    }
    set.add(listener)
    this.ensureConnected()
    return () => {
      set.delete(listener)
      if (set.size > 0) return
      this.listeners.delete(channel)
      this.lastSeq.delete(channel)
      this.send({ type: 'unsubscribe', channels: [channel] })
      if (this.listeners.size === 0) this.disconnect()
    }
  }

  /** Change d'identité (connexion, déconnexion) : nouvelle connexion avec le nouveau cookie */
  reconnect() {
    if (this.listeners.size === 0) return
    const socket = this.socket
    this.socket = null
    socket?.close()
    clearTimeout(this.retryTimer)
    this.connect()
  }

  private setStatus(status: RealtimeStatus) {
    if (this.status === status) return
    this.status = status
    this.statusListeners.forEach((fn) => fn())
  }

  private send(msg: object) {
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(msg))
  }

  private ensureConnected() {
    if (this.socket || this.retryTimer) return
    this.connect()
  }

  private connect() {
    this.retryTimer = undefined
    this.setStatus(this.openedBefore ? 'reconnecting' : 'connecting')
    const socket = new WebSocket(socketUrl())
    this.socket = socket

    socket.onopen = () => {
      this.attempt = 0
      // Reconnexion : l'état sera relu dès que le serveur aura confirmé l'abonnement
      this.resyncPending = this.openedBefore
      this.openedBefore = true
      this.lastSeq.clear()
      if (this.listeners.size) socket.send(JSON.stringify({ type: 'subscribe', channels: [...this.listeners.keys()] }))
    }

    socket.onmessage = (event) => {
      let msg: RealtimeMessage
      try {
        msg = JSON.parse(String(event.data))
      } catch {
        return
      }
      if (msg.type === 'subscribed') return this.onSubscribed(msg.data as { channels: Channel[]; seq: Record<string, number> })
      if (msg.type === 'error' || msg.type === 'unsubscribed') return
      const set = this.listeners.get(msg.channel)
      if (!set) return
      // Saut dans seq : un message a été manqué, on relit l'état complet
      const last = this.lastSeq.get(msg.channel)
      this.lastSeq.set(msg.channel, msg.seq)
      if (last !== undefined && msg.seq !== last + 1) this.resync(msg.channel)
      set.forEach((l) => l.onMessage(msg))
    }

    socket.onclose = () => {
      if (this.socket !== socket) return
      this.socket = null
      if (this.listeners.size === 0) return this.setStatus('idle')
      this.setStatus(this.openedBefore ? 'reconnecting' : 'connecting')
      this.scheduleRetry()
    }
  }

  private onSubscribed({ channels, seq }: { channels: Channel[]; seq: Record<string, number> }) {
    for (const channel of channels) this.lastSeq.set(channel, seq[channel] ?? 0)
    this.setStatus('open')
    if (this.resyncPending) {
      // Après une coupure : tout ce qui a pu changer est relu par l'API REST
      this.resyncPending = false
      channels.forEach((c) => this.resync(c))
    }
  }

  private resync(channel: Channel) {
    this.listeners.get(channel)?.forEach((l) => l.onResync?.())
  }

  // 1 s, 2 s, 4 s, 8 s… jusqu'à 30 s, ± 20 % pour que tous les onglets ne reviennent pas en même temps
  private scheduleRetry() {
    const base = Math.min(BACKOFF_MAX_MS, BACKOFF_MIN_MS * 2 ** this.attempt)
    const delay = base * (0.8 + Math.random() * 0.4)
    this.attempt++
    this.retryTimer = setTimeout(() => this.connect(), delay)
  }

  private retryNow() {
    if (!this.retryTimer) return
    clearTimeout(this.retryTimer)
    this.connect()
  }

  private disconnect() {
    clearTimeout(this.retryTimer)
    this.retryTimer = undefined
    const socket = this.socket
    this.socket = null
    socket?.close()
    this.setStatus('idle')
  }
}

export const realtime = new RealtimeClient()

/** Écoute un canal tant que le composant est affiché. onResync : relire l'état par l'API (reconnexion, message manqué). */
export function useChannel<T = Record<string, unknown>>(
  channel: Channel | null,
  onMessage: (msg: RealtimeMessage<T>) => void,
  onResync?: () => void,
) {
  // Toujours les derniers callbacks, sans se réabonner à chaque rendu
  const latest = useRef({ onMessage, onResync })
  useEffect(() => {
    latest.current = { onMessage, onResync }
  })
  useEffect(() => {
    if (!channel) return
    return realtime.subscribe(channel, {
      onMessage: (msg) => latest.current.onMessage(msg as RealtimeMessage<T>),
      onResync: () => latest.current.onResync?.(),
    })
  }, [channel])
}

export function useRealtimeStatus() {
  return useSyncExternalStore(realtime.onStatus, realtime.getStatus)
}
