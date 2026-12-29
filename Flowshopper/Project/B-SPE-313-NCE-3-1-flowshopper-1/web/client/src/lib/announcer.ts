// Annonces pour les lecteurs d'écran (issue #8) : une zone aria-live="polite", au plus une annonce
// toutes les 10 s. Ce qui arrive entre-temps est regroupé (« 3 produits mis à jour »).
import { useSyncExternalStore } from 'react'

const MIN_GAP_MS = 10_000

type Pending = { text: string; group: string; groupText: (count: number) => string }

let current = ''
let lastAt = -Infinity
let queue: Pending[] = []
let timer: ReturnType<typeof setTimeout> | undefined
const listeners = new Set<() => void>()

function emit(text: string) {
  current = text
  lastAt = Date.now()
  listeners.forEach((fn) => fn())
}

function flush() {
  timer = undefined
  if (!queue.length) return
  const groups = new Map<string, Pending[]>()
  for (const item of queue) groups.set(item.group, [...(groups.get(item.group) ?? []), item])
  queue = []
  const parts = [...groups.values()].map((items) =>
    items.length === 1 ? items[0].text : items[0].groupText(items.length),
  )
  emit(parts.join('. '))
}

/**
 * Demande une annonce. `group` regroupe les annonces du même genre ; `groupText(n)` les résume.
 * Ex. : announce('Navet : plus que 3 en stock', 'stock', (n) => `${n} produits mis à jour`)
 */
export function announce(text: string, group = text, groupText: (count: number) => string = () => text) {
  queue.push({ text, group, groupText })
  if (timer) return
  timer = setTimeout(flush, Math.max(0, lastAt + MIN_GAP_MS - Date.now()))
}

export function useAnnouncement() {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
    () => current,
  )
}
