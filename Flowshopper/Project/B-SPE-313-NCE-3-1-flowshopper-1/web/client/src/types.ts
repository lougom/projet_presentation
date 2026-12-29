// Types partagés du front : produit, rayon, Nutri-Score, suggestion…
export type NutriScore = 'A' | 'B' | 'C' | 'D' | 'E'

export type UnitBasis = 'piece' | 'kg' | 'L'

export type Department = 'Food' | 'Beverages' | 'Household' | 'Personal Care' | 'Pet' | 'Baby'

export type Product = {
  id: string
  // Nom affiché, en français (issue #63) ; originalName est celui du catalogue fourni, en anglais.
  name: string
  originalName: string
  brand: string
  department: Department
  category: string
  price: number
  unitPrice: number
  unitBasis: UnitBasis
  labels: string[]
  // null = champ vide dans le CSV : allergènes inconnus, jamais considérés comme sûrs (règle du sujet).
  allergens: string[] | null
  nutriscore: NutriScore | null
  stock: number
}

export type Nutrition = {
  energyKcal: number | null
  fatG: number | null
  saturatedFatG: number | null
  sugarsG: number | null
  saltG: number | null
  proteinG: number | null
  fiberG: number | null
}

// Fiche complète renvoyée par GET /api/products/:id.
export type ProductDetail = Product & {
  description: string
  size: number
  unit: string
  nutrition: Nutrition | null
}

// Features du contrat (section 4) : trending = populaires et habituels, dont_forget = « N'oubliez pas… »
export type RecommendationFeature = 'trending' | 'dont_forget' | 'similar' | 'for_you' | 'cold_start'

// Listes que le site demande : « usual » (vos produits habituels) compte comme « trending » dans les événements
export type SuggestionListName = RecommendationFeature | 'usual'

export type Suggestion = {
  product: Product
  reason: string
  feature: RecommendationFeature
}

// Une liste de suggestions : requestId relie l'affichage, le clic, l'ajout et le rejet (contrat, section 4).
export type SuggestionList = {
  requestId: string | null
  feature: RecommendationFeature
  items: Suggestion[]
}

export type ProductPage = {
  items: Product[]
  total: number
  page: number
  pageSize: number
  // Recherche d'un villageois qui a accepté la personnalisation (issue #25) : « on », ses produits d'abord ;
  // « off », il a choisi l'ordre standard. Absent : pas de personnalisation possible, ou la reco ne répond pas.
  personalOrder?: 'on' | 'off'
}
