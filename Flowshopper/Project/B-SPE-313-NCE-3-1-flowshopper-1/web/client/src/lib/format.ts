// Mise en forme des prix (clochettes), prix unitaires, labels et allergènes en français.
import type { Product, UnitBasis } from '../types'

const number = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 })

const unitLabels: Record<UnitBasis, string> = {
  piece: 'pièce',
  kg: 'kg',
  L: 'L',
}

export function formatBells(amount: number): string {
  return `${number.format(amount)} clochettes`
}

export function formatUnitPrice(product: Pick<Product, 'unitPrice' | 'unitBasis'>): string {
  return `${number.format(product.unitPrice)} / ${unitLabels[product.unitBasis]}`
}

const labelNames: Record<string, string> = {
  vegan: 'Végétalien',
  vegetarian: 'Végétarien',
  gluten_free: 'Sans gluten',
  lactose_free: 'Sans lactose',
  organic: 'Bio',
  ecolabel: 'Écolabel',
  fragrance_free: 'Sans parfum',
  sugar_free: 'Sans sucres',
}

export const allergenNames: Record<string, string> = {
  gluten: 'gluten',
  milk: 'lait',
  eggs: 'œufs',
  nuts: 'fruits à coque',
  peanuts: 'arachides',
  sesame: 'sésame',
  soy: 'soja',
  fish: 'poisson',
  crustaceans: 'crustacés',
  molluscs: 'mollusques',
  celery: 'céleri',
  mustard: 'moutarde',
  sulphites: 'sulfites',
}

export function formatLabel(label: string): string {
  return labelNames[label] ?? label
}

// Le parseur du catalogue transforme un champ vide en null, jamais en [] : on ne peut pas savoir s'il n'y a « aucun allergène ».
export function formatAllergens(allergens: string[] | null): string {
  if (allergens === null) return 'Allergènes non renseignés'
  if (allergens.length === 0) return 'Sans allergène déclaré'
  return `Contient : ${formatAllergenList(allergens)}`
}

// Allergènes déclarés par le villageois que le produit contient ; « unknown » si le produit ne renseigne pas les siens.
export function declaredAllergensIn(allergens: string[] | null, declared: string[]): string[] | 'unknown' {
  if (declared.length === 0) return []
  if (allergens === null) return 'unknown'
  return allergens.filter((a) => declared.includes(a))
}

export function formatAllergenList(allergens: string[]): string {
  const names = allergens.map((a) => allergenNames[a] ?? a)
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} et ${names.at(-1)}` : names[0]
}

// Le Nutri-Score et les allergènes n'ont de sens que pour ce qui se mange ou se boit, pas pour un shampoing.
export function isEdible(product: Pick<Product, 'department'>): boolean {
  return product.department === 'Food' || product.department === 'Beverages'
}

// Contenance lisible : « 400 g », « 750 ml », « 1 pièce », « 6 pièces ».
export function formatSize(size: number, unit: string): string {
  const amount = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(size)
  if (unit === 'piece') return `${amount} ${size > 1 ? 'pièces' : 'pièce'}`
  return `${amount} ${unit}`
}

const decimal = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 })

export function formatNutrient(value: number | null, unit: 'g' | 'kcal'): string {
  return value === null ? 'Non renseigné' : `${decimal.format(value)} ${unit}`
}

// Les boissons sont données pour 100 ml, le reste pour 100 g.
export function nutritionBasis(unit: string): string {
  return unit === 'ml' ? '100 ml' : '100 g'
}
