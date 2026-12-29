// Appels du front pour les produits : catalogue paginé, recherche, fiche produit.
import { rayonByKey } from '../lib/rayons'
import type { Department, NutriScore, Nutrition, Product, ProductDetail, ProductPage, UnitBasis } from '../types'

// Vide par défaut : le proxy Vite envoie /api vers Express. Une URL absolue (http://localhost:3000) marche aussi.
const apiUrl = import.meta.env.VITE_API_URL ?? ''

export const PAGE_SIZE = 12

// Produit tel que GET /api/products le renvoie (docs/api-conventions.md), seulement les champs utilisés ici.
export type ApiProduct = {
  id: string
  name: string
  nameFr: string | null
  brand: string
  category: Department
  subcategory: string
  priceBells: number
  unitPriceBells: number
  unitPriceBasis: 'per piece' | 'per kg' | 'per L'
  labels: string[]
  allergens: string[] | null
  nutriscore: NutriScore | null
  stock: number
}

type ApiProductDetail = ApiProduct & {
  description: string
  size: number
  unit: string
  nutrition: Nutrition | null
}

type ApiErrorBody = { error?: { code: string; message: string } }

// Garde le statut HTTP et le code de l'API : la fiche produit distingue « introuvable » (404) d'une panne.
export class ApiError extends Error {
  status: number
  code?: string

  constructor(status: number, message: string, code?: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

async function request<T>(path: string): Promise<T> {
  const response = await fetch(`${apiUrl}/api${path}`)
  if (!response.ok) {
    // Les erreurs de l'API ont la forme { error: { code, message } } ; sans corps JSON (serveur éteint), on garde le code HTTP.
    const body: ApiErrorBody = await response.json().catch(() => ({}))
    throw new ApiError(response.status, body.error?.message ?? `Le serveur a répondu avec l'erreur ${response.status}.`, body.error?.code)
  }
  return response.json()
}

const unitBases: Record<ApiProduct['unitPriceBasis'], UnitBasis> = { 'per piece': 'piece', 'per kg': 'kg', 'per L': 'L' }

// L'API parle anglais et suit la base ; les composants attendent le type Product du front.
export const toProduct = (p: ApiProduct): Product => ({
  id: p.id,
  name: p.nameFr ?? p.name,
  originalName: p.name,
  brand: p.brand,
  department: p.category,
  category: rayonByKey(p.subcategory)?.name ?? p.subcategory,
  price: p.priceBells,
  unitPrice: p.unitPriceBells,
  unitBasis: unitBases[p.unitPriceBasis],
  labels: p.labels,
  // null reste null : allergènes inconnus, jamais considérés comme sûrs.
  allergens: p.allergens,
  nutriscore: p.nutriscore,
  stock: p.stock,
})

export type ProductQuery = {
  page: number
  pageSize?: number
  q?: string
  rayon?: string
  diets?: string[]
  excludeAllergens?: string[]
  nutriscore?: string
  maxPrice?: number
  sort?: 'price' | '-price'
  standardOrder?: boolean
}

// Traduit les filtres du front en paramètres de GET /api/products (docs/api-conventions.md).
export async function searchProducts(query: ProductQuery): Promise<ProductPage> {
  const params = new URLSearchParams({ page: String(query.page), pageSize: String(query.pageSize ?? PAGE_SIZE) })
  if (query.q) params.set('q', query.q)
  if (query.rayon) params.set('subcategory', query.rayon)
  if (query.diets?.length) params.set('diet', query.diets.join(','))
  if (query.excludeAllergens?.length) params.set('excludeAllergens', query.excludeAllergens.join(','))
  if (query.nutriscore) params.set('nutriscore', query.nutriscore)
  if (query.maxPrice !== undefined) params.set('maxPrice', String(query.maxPrice))
  if (query.sort) params.set('sort', query.sort)
  if (query.standardOrder) params.set('order', 'standard')
  const data = await request<Omit<ProductPage, 'items'> & { items: ApiProduct[] }>(`/products?${params}`)
  return { ...data, items: data.items.map(toProduct) }
}

export function fetchProducts(page: number, rayon?: string): Promise<ProductPage> {
  return searchProducts({ page, rayon })
}

export async function fetchProduct(id: string): Promise<ProductDetail> {
  const p = await request<ApiProductDetail>(`/products/${encodeURIComponent(id)}`)
  return { ...toProduct(p), description: p.description, size: p.size, unit: p.unit, nutrition: p.nutrition }
}
