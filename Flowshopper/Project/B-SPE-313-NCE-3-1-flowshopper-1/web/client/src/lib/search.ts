// État de la recherche dans l'adresse (texte, filtres, tri, comparaison) et listes d'options des filtres.
import type { ProductQuery } from '../api/products'
import { allergenNames } from './format'
import { rayonByKey } from './rayons'

// Filtres de la recherche, gardés dans l'adresse : partageables, et le bouton retour du navigateur les retrouve.
export type SearchState = {
  q: string
  rayon: string
  diets: string[]
  excludeAllergens: string[]
  nutriscore: string
  maxPrice: string
  sort: '' | 'price' | '-price'
  // « Ordre standard » choisi à la place de l'ordre personnalisé (issue #25)
  standardOrder: boolean
  page: number
  compare: string[]
}

export const DIET_OPTIONS = [
  { value: 'vegan', label: 'Végétalien' },
  { value: 'vegetarian', label: 'Végétarien' },
  { value: 'gluten_free', label: 'Sans gluten' },
]

export const ALLERGEN_OPTIONS = Object.entries(allergenNames)
  .map(([value, label]) => ({ value, label: label[0].toUpperCase() + label.slice(1) }))
  .sort((a, b) => a.label.localeCompare(b.label, 'fr'))

export const NUTRISCORE_OPTIONS = ['A', 'B', 'C', 'D']

export const MAX_COMPARED = 3

const list = (value: string | null, allowed: string[]) => (value ? value.split(',').filter((v) => allowed.includes(v)) : [])

export function readSearch(params: URLSearchParams): SearchState {
  const sort = params.get('tri')
  const maxPrice = params.get('prixMax') ?? ''
  return {
    q: params.get('q')?.trim() ?? '',
    rayon: rayonByKey(params.get('rayon')) ? params.get('rayon')! : '',
    diets: list(params.get('regime'), DIET_OPTIONS.map((o) => o.value)),
    excludeAllergens: list(params.get('sans'), ALLERGEN_OPTIONS.map((o) => o.value)),
    nutriscore: NUTRISCORE_OPTIONS.includes(params.get('nutri') ?? '') ? params.get('nutri')! : '',
    maxPrice: /^\d+$/.test(maxPrice) ? maxPrice : '',
    sort: sort === 'price' || sort === '-price' ? sort : '',
    standardOrder: params.get('ordre') === 'standard',
    page: Math.max(1, Number(params.get('page')) || 1),
    compare: (params.get('comparer') ?? '').split(',').filter((id) => /^FS-\d{4}$/.test(id)).slice(0, MAX_COMPARED),
  }
}

export function writeSearch(state: SearchState): URLSearchParams {
  const params = new URLSearchParams()
  if (state.q) params.set('q', state.q)
  if (state.rayon) params.set('rayon', state.rayon)
  if (state.diets.length) params.set('regime', state.diets.join(','))
  if (state.excludeAllergens.length) params.set('sans', state.excludeAllergens.join(','))
  if (state.nutriscore) params.set('nutri', state.nutriscore)
  if (state.maxPrice) params.set('prixMax', state.maxPrice)
  if (state.sort) params.set('tri', state.sort)
  if (state.standardOrder) params.set('ordre', 'standard')
  if (state.page > 1) params.set('page', String(state.page))
  if (state.compare.length) params.set('comparer', state.compare.join(','))
  return params
}

export function toProductQuery(state: SearchState): ProductQuery {
  return {
    page: state.page,
    q: state.q || undefined,
    rayon: state.rayon || undefined,
    diets: state.diets,
    excludeAllergens: state.excludeAllergens,
    nutriscore: state.nutriscore || undefined,
    maxPrice: state.maxPrice ? Number(state.maxPrice) : undefined,
    sort: state.sort || undefined,
    standardOrder: state.standardOrder || undefined,
  }
}

export const activeFilterCount = (s: SearchState) =>
  (s.rayon ? 1 : 0) + s.diets.length + s.excludeAllergens.length + (s.nutriscore ? 1 : 0) + (s.maxPrice ? 1 : 0)
