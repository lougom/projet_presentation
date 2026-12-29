// Budget de courses du villageois (issue #40). Gardé seulement dans ce navigateur : le site n'a pas besoin
// de connaître le budget de quelqu'un (minimisation, PRIVACY.md section 2).
import { useCallback, useState } from 'react'

const keyFor = (villagerId: string) => `flowshopper.budget.${villagerId}`

function read(villagerId: string): number | null {
  try {
    const value = Number(localStorage.getItem(keyFor(villagerId)))
    return Number.isInteger(value) && value > 0 ? value : null
  } catch {
    return null
  }
}

export function useBudget(villagerId: string) {
  const [budget, setBudget] = useState<number | null>(() => read(villagerId))

  const save = useCallback(
    (value: number | null) => {
      setBudget(value)
      try {
        if (value === null) localStorage.removeItem(keyFor(villagerId))
        else localStorage.setItem(keyFor(villagerId), String(value))
      } catch {
        // Stockage indisponible (navigation privée) : le budget vaut pour cette visite seulement
      }
    },
    [villagerId],
  )

  return { budget, save }
}
