import { Router } from 'express';
import { query } from '../db.ts';
import { badRequest, notFound } from '../errors.ts';
import { parsePagination } from '../pagination.ts';
import { reorderSearch } from '../reco.ts';
import { normalize } from '../text.ts';

export const productsRouter = Router();

// Une ligne de la table product (snake_case, comme en base)
export interface ProductRow {
  id: string;
  name: string;
  name_fr: string | null;
  brand: string;
  category: string;
  subcategory: string;
  description: string;
  size: number;
  unit: string;
  price_bells: number;
  unit_price_bells: number;
  unit_price_basis: 'per kg' | 'per L' | 'per piece';
  labels: string[];
  allergens: string[] | null;
  stock: number;
  energy_kcal: number | null;
  fat_g: number | null;
  saturated_fat_g: number | null;
  sugars_g: number | null;
  salt_g: number | null;
  protein_g: number | null;
  fiber_g: number | null;
  nutriscore: 'A' | 'B' | 'C' | 'D' | 'E' | null;
}

// Un produit tel que l'API le renvoie (camelCase, voir docs/api-conventions.md)
export interface Product {
  id: string;
  name: string;
  /** Nom traduit (issue #63) ; null si le produit n'a pas encore de traduction */
  nameFr: string | null;
  brand: string;
  category: string;
  subcategory: string;
  description: string;
  size: number;
  unit: string;
  priceBells: number;
  unitPriceBells: number;
  unitPriceBasis: ProductRow['unit_price_basis'];
  labels: string[];
  /** null = allergènes inconnus (jamais considérés comme sûrs), [] = aucun allergène */
  allergens: string[] | null;
  stock: number;
  nutrition: {
    energyKcal: number | null;
    fatG: number | null;
    saturatedFatG: number | null;
    sugarsG: number | null;
    saltG: number | null;
    proteinG: number | null;
    fiberG: number | null;
  } | null;
  nutriscore: ProductRow['nutriscore'];
}

export const toApi = (p: ProductRow): Product => ({
  id: p.id,
  name: p.name,
  nameFr: p.name_fr,
  brand: p.brand,
  category: p.category,
  subcategory: p.subcategory,
  description: p.description,
  size: p.size,
  unit: p.unit,
  priceBells: p.price_bells,
  unitPriceBells: p.unit_price_bells,
  unitPriceBasis: p.unit_price_basis,
  labels: p.labels,
  allergens: p.allergens,
  stock: p.stock,
  nutrition: p.energy_kcal == null ? null : {
    energyKcal: p.energy_kcal, fatG: p.fat_g, saturatedFatG: p.saturated_fat_g,
    sugarsG: p.sugars_g, saltG: p.salt_g, proteinG: p.protein_g, fiberG: p.fiber_g,
  },
  nutriscore: p.nutriscore,
});

const asString = (value: unknown) => (typeof value === 'string' && value !== '' ? value : undefined);

const DIETS = ['vegan', 'vegetarian', 'gluten_free'] as const;
const ALLERGENS = ['celery', 'crustaceans', 'eggs', 'fish', 'gluten', 'milk', 'molluscs', 'mustard', 'nuts', 'peanuts', 'sesame', 'soy', 'sulphites'];
const NUTRISCORES = ['A', 'B', 'C', 'D', 'E'];
const SORTS: Record<string, string> = { price: 'price_bells ASC, id', '-price': 'price_bells DESC, id' };

// Liste séparée par des virgules (?diet=vegan,gluten_free), chaque valeur vérifiée.
function parseList(q: Record<string, unknown>, parameter: string, allowed: readonly string[]): string[] {
  const raw = asString(q[parameter]);
  if (!raw) return [];
  const values = raw.split(',').map((v) => v.trim()).filter(Boolean);
  const unknown = values.filter((v) => !allowed.includes(v));
  if (unknown.length > 0) {
    throw badRequest('invalid_parameter', `${parameter} accepte : ${allowed.join(', ')}`, { parameter, values: unknown });
  }
  return values;
}

// GET /api/products?q=pain&subcategory=Bakery&diet=vegan&excludeAllergens=gluten,milk&nutriscore=B&maxPrice=300&sort=price&page=1
// (&order=standard : sans les produits habituels du villageois en premier)
productsRouter.get('/', async (req, res) => {
  const { page, pageSize, offset } = parsePagination(req.query);
  const where: string[] = [];
  const params: unknown[] = [];
  const param = (value: unknown) => {
    params.push(value);
    return `$${params.length}`;
  };

  // Recherche dans les noms français et anglais, les mots-clés, la marque et la description, sans tenir compte
  // des accents (« oeufs » trouve « Œufs »). % et _ tapés par le villageois sont pris au pied de la lettre.
  const q = asString(req.query.q);
  let relevance = '';
  if (q) {
    const pattern = param(`%${normalize(q.trim()).replace(/[\\%_]/g, (c) => `\\${c}`)}%`);
    where.push(`search_text LIKE ${pattern}`);
    // Sans tri demandé, les produits dont le nom contient le mot passent avant ceux qui ne le citent qu'ailleurs.
    relevance = `(search_name LIKE ${pattern}) DESC, `;
  }
  for (const field of ['category', 'subcategory'] as const) {
    const value = asString(req.query[field]);
    if (value) where.push(`${field} = ${param(value)}`);
  }

  for (const diet of parseList(req.query, 'diet', DIETS)) {
    // Un produit végétalien convient aussi à un régime végétarien.
    if (diet === 'vegetarian') where.push(`labels && ARRAY['vegetarian', 'vegan']`);
    else where.push(`${param(diet)} = ANY(labels)`);
  }

  // « Sans tel allergène » : un produit aux allergènes inconnus (NULL) n'est jamais garanti sans, donc exclu.
  const excluded = parseList(req.query, 'excludeAllergens', ALLERGENS);
  if (excluded.length > 0) where.push(`allergens IS NOT NULL AND NOT (allergens && ${param(excluded)}::text[])`);

  // Nutri-Score minimum : ?nutriscore=B garde A et B.
  const nutriscore = asString(req.query.nutriscore);
  if (nutriscore) {
    if (!NUTRISCORES.includes(nutriscore)) {
      throw badRequest('invalid_parameter', 'nutriscore vaut A, B, C, D ou E', { parameter: 'nutriscore' });
    }
    where.push(`nutriscore IS NOT NULL AND nutriscore <= ${param(nutriscore)}`);
  }

  const maxPrice = asString(req.query.maxPrice);
  if (maxPrice !== undefined) {
    const value = Number(maxPrice);
    if (!Number.isInteger(value) || value < 0) {
      throw badRequest('invalid_parameter', 'maxPrice doit être un entier positif', { parameter: 'maxPrice' });
    }
    where.push(`price_bells <= ${param(value)}`);
  }

  const sort = asString(req.query.sort);
  if (sort !== undefined && !SORTS[sort]) {
    throw badRequest('invalid_parameter', 'sort vaut price ou -price', { parameter: 'sort' });
  }
  const orderBy = sort ? SORTS[sort] : `${relevance}id`;
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const order = asString(req.query.order);
  if (order !== undefined && order !== 'personal' && order !== 'standard') {
    throw badRequest('invalid_parameter', 'order vaut personal ou standard', { parameter: 'order' });
  }
  // Issue #25 : un villageois qui a accepté la personnalisation voit d'abord ce qu'il achète.
  // Seulement pour une recherche sans tri choisi ; « standard » garde l'ordre de tout le monde.
  const villagerId = req.auth?.kind === 'villager' ? req.auth.villagerId : null;
  const personalizable = Boolean(q) && !sort && villagerId !== null && (await personalizationAllowed(villagerId));

  const { rows: [{ total }] } = await query<{ total: number }>(`SELECT count(*)::int AS total FROM product ${whereSql}`, params);
  const standardPage = (limit: number, from: number) =>
    query<ProductRow>(`SELECT * FROM product ${whereSql} ORDER BY ${orderBy} LIMIT ${limit} OFFSET ${from}`, params);

  if (!personalizable || order === 'standard') {
    const { rows } = await standardPage(pageSize, offset);
    res.json({ items: rows.map(toApi), total, page, pageSize, ...(personalizable && { personalOrder: 'off' }) });
    return;
  }

  // La reco réordonne les 100 premiers résultats ; au-delà, l'ordre standard continue
  const { rows: top } = await query<{ id: string }>(
    `SELECT id FROM product ${whereSql} ORDER BY ${orderBy} LIMIT ${REORDERED_RESULTS}`, params,
  );
  const reordered = await reorderSearch({ villagerId: villagerId!, query: q!.trim(), productIds: top.map((r) => r.id) });
  if (!reordered) {
    // La reco ne répond pas : l'ordre standard, sans rien signaler
    const { rows } = await standardPage(pageSize, offset);
    res.json({ items: rows.map(toApi), total, page, pageSize });
    return;
  }
  const ids = reordered.productIds.slice(offset, offset + pageSize);
  const { rows: picked } = await query<ProductRow>('SELECT * FROM product WHERE id = ANY($1)', [ids]);
  const byId = new Map(picked.map((row) => [row.id, row]));
  const rows = ids.map((id) => byId.get(id)!).filter(Boolean);
  if (rows.length < pageSize && offset + rows.length < total) {
    const from = Math.max(offset, reordered.productIds.length);
    rows.push(...(await standardPage(pageSize - rows.length, from)).rows);
  }
  res.json({ items: rows.map(toApi), total, page, pageSize, personalOrder: 'on', requestId: reordered.requestId });
});

const REORDERED_RESULTS = 100;

// Le villageois a-t-il accepté « Personnaliser mes suggestions » ?
export async function personalizationAllowed(villagerId: string) {
  const { rows } = await query<{ granted: boolean }>(
    "SELECT granted FROM current_consent WHERE villager_id = $1 AND purpose = 'personalization'", [villagerId],
  );
  return rows[0]?.granted === true;
}

// GET /api/products/FS-0001
productsRouter.get('/:id', async (req, res) => {
  const { rows: [product] } = await query<ProductRow>('SELECT * FROM product WHERE id = $1', [req.params.id]);
  if (!product) throw notFound('product_not_found', `Produit ${req.params.id} introuvable`);
  res.json(toApi(product));
});
