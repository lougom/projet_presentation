// Listes de suggestions repliées par le villageois (« Pour bien commencer », « Populaire sur l'île »…).
// Gardé dans ce navigateur : une liste repliée le reste au prochain passage. Sans stockage possible, tout reste ouvert.
const KEY = 'fs_suggestions_collapsed'

function read(): string[] {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : []
  } catch {
    return []
  }
}

export const isCollapsed = (list: string) => read().includes(list)

export function setCollapsed(list: string, collapsed: boolean) {
  const others = read().filter((l) => l !== list)
  try {
    localStorage.setItem(KEY, JSON.stringify(collapsed ? [...others, list] : others))
  } catch {
    // stockage indisponible (navigation privée stricte) : le choix vaut pour cette page seulement
  }
}
