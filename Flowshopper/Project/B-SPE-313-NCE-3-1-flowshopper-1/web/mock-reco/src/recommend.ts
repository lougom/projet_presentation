// Les 5 features et le réordonnancement de la recherche, calculés simplement à partir des CSV.
// Le but n'est pas d'être bon, mais de renvoyer des réponses réalistes au format du contrat.
import { type Catalog, type Product, type Villager, daysBetween } from './data.ts';

export interface Suggestion {
  productId: string;
  score: number;
  reason: string;
}

export interface Preferences {
  diets: string[];
  allergens: string[];
  favoriteCategories: string[];
}

const noPreferences: Preferences = { diets: [], allergens: [], favoriteCategories: [] };

const rayons: Record<string, string> = {
  Bakery: 'Boulangerie',
  'Dairy & Eggs': 'Crèmerie',
  'Fruits & Vegetables': 'Fruits et légumes',
  'Meat & Fish': 'Viandes et poissons',
  Frozen: 'Surgelés',
  Pantry: 'Épicerie',
  'Snacks & Sweets': 'Biscuits et confiseries',
  'Water & Soft Drinks': 'Eaux et sodas',
  'Juices & Smoothies': 'Jus et smoothies',
  Cleaning: 'Entretien',
  'Paper & Kitchen': 'Papier et cuisine',
  'Hair & Body': 'Cheveux et corps',
  Hygiene: 'Hygiène',
  'Oral Care': 'Soin dentaire',
  Baby: 'Bébé',
  Pet: 'Animaux',
};

const rayon = (subcategory: string) => rayons[subcategory] ?? subcategory;

const edibleCategories = new Set(['Food', 'Beverages', 'Baby']);

// Règle commune (CONTRACT.md, section 3 et 6) : jamais d'allergène déclaré, jamais d'allergènes inconnus
// pour un villageois qui en a déclaré au moins un, régimes respectés, jamais un produit en rupture.
export function isSafe(product: Product, prefs: Preferences): boolean {
  if (product.stock <= 0) return false;
  if (!edibleCategories.has(product.category)) return true;
  if (prefs.allergens.length > 0) {
    if (product.allergens === null) return false;
    if (product.allergens.some((a) => prefs.allergens.includes(a))) return false;
  }
  for (const diet of prefs.diets) {
    if (diet === 'vegan' && !product.labels.includes('vegan')) return false;
    if (diet === 'vegetarian' && !product.labels.some((l) => l === 'vegan' || l === 'vegetarian')) return false;
    if (diet === 'gluten_free' && !product.labels.includes('gluten_free') && (product.allergens ?? ['gluten']).includes('gluten')) return false;
  }
  return true;
}

export const preferencesOf = (villager: Villager | undefined): Preferences => villager ?? noPreferences;

// Scores ramenés entre 0 et 1, arrondis : le premier vaut toujours 1.
function finish(scored: { product: Product; score: number; reason: string }[], k: number): Suggestion[] {
  const top = scored.sort((a, b) => b.score - a.score || a.product.id.localeCompare(b.product.id)).slice(0, k);
  const max = top[0]?.score || 1;
  return top.map(({ product, score, reason }) => ({
    productId: product.id,
    score: Math.round((score / max) * 1000) / 1000,
    reason,
  }));
}

export function popular(catalog: Catalog, prefs: Preferences, k: number): Suggestion[] {
  const scored = [];
  for (const [id, buyers] of catalog.recentBuyers) {
    const product = catalog.products.get(id);
    if (product && isSafe(product, prefs)) {
      scored.push({ product, score: buyers, reason: `Acheté par ${buyers} villageois ces 30 derniers jours` });
    }
  }
  return finish(scored, k);
}

export function usual(catalog: Catalog, villager: Villager, k: number): Suggestion[] {
  const lastOrders = (catalog.orders.get(villager.id) ?? []).slice(-10);
  const counts = new Map<string, number>();
  for (const order of lastOrders) for (const id of new Set(order)) counts.set(id, (counts.get(id) ?? 0) + 1);
  const scored = [];
  for (const [id, count] of counts) {
    const product = catalog.products.get(id);
    if (product && count >= 2 && isSafe(product, villager)) {
      scored.push({ product, score: count, reason: `Dans ${count} de vos ${lastOrders.length} dernières commandes` });
    }
  }
  return finish(scored, k);
}

export function dontForget(catalog: Catalog, villager: Villager, k: number): Suggestion[] {
  const scored = [];
  for (const [id, purchase] of catalog.purchases.get(villager.id) ?? []) {
    const product = catalog.products.get(id);
    const dates = [...new Set(purchase.dates)].sort();
    if (!product || dates.length < 3 || !isSafe(product, villager)) continue;
    const interval = daysBetween(dates[0], dates.at(-1)!) / (dates.length - 1);
    const since = daysBetween(dates.at(-1)!, catalog.today);
    // Proposé quand le délai habituel entre deux achats est presque écoulé, pas quand le villageois a arrêté d'en acheter.
    const ratio = since / interval;
    if (interval >= 1 && ratio >= 0.8 && ratio <= 2) {
      scored.push({
        product,
        score: 2 - Math.abs(1 - ratio),
        reason: `Vous en prenez environ tous les ${Math.round(interval)} jours, dernier achat il y a ${since} jours`,
      });
    }
  }
  return finish(scored, k);
}

// Nom sans la marque ni la contenance : « Coral Bay Gourmet Baguette 1 piece » → « baguette ».
function itemName(product: Product): string {
  return product.name
    .slice(product.name.startsWith(product.brand) ? product.brand.length : 0)
    .replace(/\s+(\d[\d.,]*\s*(g|kg|ml|l|piece|pieces)|pack of \d+|\d+ piece)$/i, '')
    .trim()
    .toLowerCase();
}

const nutriRank = (score: string | null) => (score ? 'ABCDE'.indexOf(score) : 5);

export function similar(catalog: Catalog, source: Product, prefs: Preferences, k: number, replace: boolean): Suggestion[] {
  const sourceItem = itemName(source);
  const scored = [];
  for (const product of catalog.products.values()) {
    if (product.id === source.id || product.subcategory !== source.subcategory || !isSafe(product, prefs)) continue;
    const sameItem = itemName(product) === sourceItem;
    // Le même produit dans une autre taille n'est pas une suggestion utile (sujet).
    if (sameItem && product.brand === source.brand) continue;

    const parts = [sameItem ? `Même produit chez ${product.brand}` : `Même rayon (${rayon(product.subcategory)})`];
    let score = sameItem ? 2 : 0;
    score += product.labels.filter((l) => source.labels.includes(l)).length * 0.3;
    // Prix unitaires comparés seulement sur la même base (au kilo, au litre, à la pièce).
    if (product.unitBasis === source.unitBasis && source.unitPrice > 0) {
      const ratio = product.unitPrice / source.unitPrice;
      score += Math.max(0, 1 - Math.abs(1 - ratio));
      const percent = Math.round(Math.abs(1 - ratio) * 100);
      if (percent >= 5) parts.push(`${percent} % ${ratio < 1 ? 'moins cher' : 'plus cher'}`);
    }
    if (product.nutriscore && nutriRank(product.nutriscore) < nutriRank(source.nutriscore)) {
      score += 0.5;
      parts.push(`Nutri-Score ${product.nutriscore}`);
    }
    if (replace) parts.push('en stock');
    const reason = parts.join(', ');
    scored.push({ product, score, reason });
  }
  return finish(scored, k);
}

export function forYou(catalog: Catalog, villager: Villager, k: number): Suggestion[] {
  const mine = catalog.purchases.get(villager.id) ?? new Map();
  const favourites = [...mine].sort((a, b) => b[1].dates.length - a[1].dates.length).slice(0, 10);
  const candidates = new Map<string, { score: number; anchor: string; anchorScore: number }>();
  for (const [anchorId] of favourites) {
    for (const [id, together] of catalog.coPurchases.get(anchorId) ?? []) {
      if (mine.has(id)) continue;
      const entry = candidates.get(id) ?? { score: 0, anchor: anchorId, anchorScore: 0 };
      entry.score += together;
      if (together > entry.anchorScore) Object.assign(entry, { anchor: anchorId, anchorScore: together });
      candidates.set(id, entry);
    }
  }
  const scored = [];
  for (const [id, { score, anchor }] of candidates) {
    const product = catalog.products.get(id);
    if (product && isSafe(product, villager)) {
      const anchorName = catalog.products.get(anchor)?.name ?? anchor;
      scored.push({ product, score, reason: `Les villageois qui achètent votre ${anchorName} prennent aussi ce produit` });
    }
  }
  return finish(scored, k);
}

// Nouveau villageois : populaires dans ses catégories préférées, complétés par les populaires de l'île.
export function coldStart(catalog: Catalog, prefs: Preferences, k: number): Suggestion[] {
  const scored = [];
  for (const [id, buyers] of catalog.recentBuyers) {
    const product = catalog.products.get(id);
    if (!product || !isSafe(product, prefs)) continue;
    const favourite = prefs.favoriteCategories.includes(product.subcategory);
    scored.push({
      product,
      // Une catégorie préférée passe toujours devant, quel que soit le nombre d'acheteurs.
      score: buyers + (favourite ? 10_000 : 0),
      reason: favourite ? `Populaire en ${rayon(product.subcategory)}, l'une de vos catégories préférées` : 'Populaire sur l\'île',
    });
  }
  return finish(scored, k);
}

// Garde tous les résultats de la recherche (c'est le villageois qui cherche) et remonte ceux qu'il achète.
export function searchReorder(catalog: Catalog, villager: Villager | undefined, productIds: string[]): Suggestion[] {
  const mine = villager ? catalog.purchases.get(villager.id) : undefined;
  const scored = productIds.map((id, position) => {
    const product = catalog.products.get(id)!;
    const bought = mine?.get(id)?.dates.length ?? 0;
    const boost = villager && bought > 0 && isSafe(product, villager) ? 1 + Math.min(bought, 10) / 10 : 0;
    return {
      product,
      score: 1 - position / (productIds.length + 1) + boost,
      reason: boost > 0 ? `Vous l'avez acheté ${bought} fois` : 'Ordre de la recherche',
    };
  });
  return finish(scored, productIds.length);
}
