// Évite qu'un produit apparaisse dans plusieurs listes de suggestions d'une même page : chaque liste exclut ceux déjà affichés plus haut.
import { useCallback, useMemo, useState } from 'react'

// Plusieurs listes de suggestions l'une sous l'autre : un produit déjà montré plus haut ne se répète pas plus bas.
// `order` donne l'ordre d'affichage ; chaque liste écarte les produits affichés par celles d'avant.
export function useDistinctLists(order: string[]) {
  const [shown, setShown] = useState<Record<string, string[]>>({})

  const report = useCallback((list: string, ids: string[]) => {
    setShown((current) => (current[list]?.join(',') === ids.join(',') ? current : { ...current, [list]: ids }))
  }, [])

  const orderKey = order.join(',')
  const handlers = useMemo(
    () => Object.fromEntries(orderKey.split(',').map((list) => [list, (ids: string[]) => report(list, ids)])),
    [orderKey, report],
  )

  return (list: string) => {
    const before = order.slice(0, order.indexOf(list)).flatMap((previous) => shown[previous] ?? [])
    return { exclude: before, onShown: handlers[list] }
  }
}
