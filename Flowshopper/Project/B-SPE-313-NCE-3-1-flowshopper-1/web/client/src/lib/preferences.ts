// Libellés des préférences (issue #18) : clés du contrat (section 6) → mots simples affichés.
import type { Villager } from '../api/auth'
import { type Display, type Preferences, TEXT_SIZES, type TextSize } from '../api/preferences'

export const DIETS: Record<string, { label: string; help: string }> = {
  vegetarian: { label: 'Végétarien', help: 'sans viande ni poisson' },
  vegan: { label: 'Végétalien', help: 'aucun produit d’origine animale' },
  gluten_free: { label: 'Sans gluten', help: 'pas de blé, orge ni seigle' },
}

export const ALLERGENS: Record<string, string> = {
  peanuts: 'Arachides',
  celery: 'Céleri',
  crustaceans: 'Crustacés',
  nuts: 'Fruits à coque',
  gluten: 'Gluten',
  milk: 'Lait',
  molluscs: 'Mollusques',
  mustard: 'Moutarde',
  eggs: 'Œufs',
  fish: 'Poisson',
  sesame: 'Sésame',
  soy: 'Soja',
  sulphites: 'Sulfites',
}

// Les rayons alimentaires du catalogue (contrat : favoriteCategories)
export const FAVORITE_CATEGORIES = [
  'Bakery', 'Dairy & Eggs', 'Fruits & Vegetables', 'Meat & Fish', 'Frozen', 'Pantry',
  'Snacks & Sweets', 'Juices & Smoothies', 'Water & Soft Drinks',
]

/** Préférences actuelles du villageois connecté, pour pré-remplir les formulaires */
export function preferencesOf(villager: Villager): Preferences {
  return {
    diets: villager.declaredDiets,
    allergens: villager.declaredAllergens,
    favoriteCategories: villager.favoriteCategories,
    suggestionCount: villager.displayPrefs?.suggestionCount === 3 ? 3 : 5,
    display: displayOf(villager.displayPrefs),
  }
}

export const toggle = (list: string[], value: string, on: boolean) =>
  on ? [...new Set([...list, value])] : list.filter((v) => v !== value)

/** Réglages d'affichage enregistrés (issue #28) : seulement des booléens connus, le reste à false */
export function displayOf(prefs: Record<string, unknown> | null | undefined): Display {
  const saved = prefs?.textSize as TextSize
  const textSize = TEXT_SIZES.includes(saved) ? saved : prefs?.largeText === true ? 125 : 100
  return {
    largeText: textSize > 100,
    largeTargets: prefs?.largeTargets === true,
    highContrast: prefs?.highContrast === true,
    reducedMotion: prefs?.reducedMotion === true,
    textSize,
  }
}
