// Produits et suggestions d'exemple, utilisés par la page de démonstration des composants.
import type { Product, Suggestion } from '../types'

export const baguette: Product = {
  id: 'FS-0001',
  name: 'Coral Bay Gourmet Baguette 1 piece',
  originalName: 'Coral Bay Gourmet Baguette 1 piece',
  brand: 'Coral Bay Gourmet',
  department: 'Food',
  category: 'Boulangerie',
  price: 173,
  unitPrice: 173,
  unitBasis: 'piece',
  labels: ['vegan'],
  allergens: ['gluten'],
  nutriscore: 'C',
  stock: 59,
}

export const basicBaguette: Product = {
  id: 'FS-0013',
  name: 'Flowshopper Basics Baguette 1 piece',
  originalName: 'Flowshopper Basics Baguette 1 piece',
  brand: 'Flowshopper Basics',
  department: 'Food',
  category: 'Boulangerie',
  price: 83,
  unitPrice: 83,
  unitBasis: 'piece',
  labels: ['vegan'],
  allergens: ['gluten'],
  nutriscore: 'C',
  stock: 59,
}

export const muffins: Product = {
  id: 'FS-0014',
  name: 'Flowshopper Basics Blueberry muffins pack of 4',
  originalName: 'Flowshopper Basics Blueberry muffins pack of 4',
  brand: 'Flowshopper Basics',
  department: 'Food',
  category: 'Boulangerie',
  price: 286,
  unitPrice: 71.5,
  unitBasis: 'piece',
  labels: ['vegetarian'],
  allergens: ['eggs', 'gluten', 'milk'],
  nutriscore: 'E',
  stock: 0,
}

export const apples: Product = {
  id: 'FS-0183',
  name: 'Driftwood Farms Gala apples 2 kg',
  originalName: 'Driftwood Farms Gala apples 2 kg',
  brand: 'Driftwood Farms',
  department: 'Food',
  category: 'Fruits et légumes',
  price: 648,
  unitPrice: 324,
  unitBasis: 'kg',
  labels: ['vegan', 'gluten_free', 'organic'],
  allergens: [],
  nutriscore: 'A',
  stock: 89,
}

export const oliveOil: Product = {
  id: 'FS-0313',
  name: 'Coral Bay Gourmet Classic olive oil 1 L',
  originalName: 'Coral Bay Gourmet Classic olive oil 1 L',
  brand: 'Coral Bay Gourmet',
  department: 'Food',
  category: 'Épicerie',
  price: 1243,
  unitPrice: 1243,
  unitBasis: 'L',
  labels: ['vegan', 'gluten_free'],
  allergens: null,
  nutriscore: 'B',
  stock: 12,
}

export const sampleSuggestions: Suggestion[] = [
  { product: baguette, reason: 'Dans 8 de vos 10 dernières commandes.', feature: 'trending' },
  { product: apples, reason: "Dernier achat il y a 12 jours, d'habitude tous les 10 jours.", feature: 'trending' },
  { product: oliveOil, reason: 'Souvent acheté avec vos fusilli.', feature: 'for_you' },
]
