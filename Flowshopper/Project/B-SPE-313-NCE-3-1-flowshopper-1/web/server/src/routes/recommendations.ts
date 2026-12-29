// Suggestions affichées par la boutique (issue #14) : la liste vient de la reco, les produits de notre base.
// Chaque suggestion garde sa raison. Si la reco ne répond pas : 503 reco_unavailable, la page continue sans.
import { Router } from 'express';
import { requireVillager } from '../auth.ts';
import { query } from '../db.ts';
import { ApiError, badRequest, notFound } from '../errors.ts';
import { FEATURES, type Feature, PERSONAL, contractFeature, fetchRecommendations } from '../reco.ts';
import { type ProductRow, personalizationAllowed, toApi } from './products.ts';

export const recommendationsRouter = Router();
export const dismissedSuggestionsRouter = Router();
dismissedSuggestionsRouter.use(requireVillager);

const MAX_K = 20;

function readFeature(value: unknown): Feature {
  if (!FEATURES.includes(value as Feature)) {
    throw badRequest('invalid_parameter', `feature accepte : ${FEATURES.join(', ')}`, { parameter: 'feature' });
  }
  return value as Feature;
}

function readK(value: unknown): number {
  if (value === undefined) return 5;
  const k = Number(value);
  if (!Number.isInteger(k) || k < 1 || k > MAX_K) {
    throw badRequest('invalid_parameter', `k doit être un entier entre 1 et ${MAX_K}`, { parameter: 'k' });
  }
  return k;
}

function readProductId(value: unknown, required: boolean): string | undefined {
  if (value === undefined && !required) return undefined;
  if (typeof value !== 'string' || !/^FS-\d{4}$/.test(value)) {
    throw badRequest('invalid_parameter', 'productId doit avoir la forme FS-0001', { parameter: 'productId' });
  }
  return value;
}

// Rayons qui se mangent ou se boivent : un produit sans allergènes renseignés n'y est jamais sûr.
const EDIBLE = new Set(['Food', 'Beverages', 'Baby']);

// Le site revérifie ce que la reco renvoie (CONTRACT.md, section 5) : un produit en rupture ou qui
// contient un allergène déclaré par le villageois n'est jamais proposé, même si la reco se trompe.
export function isSuggestible(product: ProductRow, declaredAllergens: string[]) {
  if (product.stock <= 0) return false;
  if (declaredAllergens.length === 0) return true;
  if (product.allergens === null) return !EDIBLE.has(product.category);
  return !product.allergens.some((a) => declaredAllergens.includes(a));
}

async function preferencesOf(villagerId: string | null) {
  if (!villagerId) return { allergens: [], diets: [], favoriteCategories: [] };
  const { rows: [v] } = await query<{ declared_allergens: string[]; declared_diets: string[]; favorite_categories: string[] }>(
    'SELECT declared_allergens, declared_diets, favorite_categories FROM villager WHERE id = $1', [villagerId],
  );
  return { allergens: v?.declared_allergens ?? [], diets: v?.declared_diets ?? [], favoriteCategories: v?.favorite_categories ?? [] };
}

// GET /api/recommendations?feature=for_you&k=5 (&productId=FS-0001 pour similar ; feature=usual : vos produits habituels)
recommendationsRouter.get('/', async (req, res) => {
  const feature = readFeature(req.query.feature);
  const k = readK(req.query.k);
  const productId = readProductId(req.query.productId, feature === 'similar');
  const replace = feature === 'similar' && req.query.purpose === 'replace';

  const villagerId = req.auth?.kind === 'villager' ? req.auth.villagerId : null;
  // Sans consentement, la reco ne reçoit pas l'identifiant : suggestions non personnalisées seulement.
  const personalized = villagerId !== null && (await personalizationAllowed(villagerId));
  const preferences = await preferencesOf(villagerId);
  if (PERSONAL.includes(feature) && !personalized) {
    throw new ApiError(422, 'consent_required', 'Ces suggestions demandent le consentement « Personnaliser mes suggestions »');
  }

  const { rows: dismissed } = villagerId
    ? await query<{ product_id: string }>(
      'SELECT product_id FROM suggestion_dismissal WHERE villager_id = $1 AND feature = $2', [villagerId, feature],
    )
    : { rows: [] };
  const hidden = new Set(dismissed.map((d) => d.product_id));
  if (productId) hidden.add(productId);

  // Cold start (issue #20) : un nouveau villageois n'a pas d'historique, les suggestions partent seulement de ce qu'il
  // a déclaré. Ses préférences passent toujours dans la requête, sans identifiant : rien à stocker côté reco.
  const coldStart = feature === 'cold_start';
  const sendPrefs = !personalized || coldStart;
  const list = await fetchRecommendations(feature, {
    villagerId: personalized && !coldStart ? villagerId! : undefined,
    productId,
    purpose: replace ? 'replace' : undefined,
    // Sans consentement, la reco ne connaît pas le profil : allergènes et régimes passent dans la requête (section 6).
    allergens: sendPrefs && preferences.allergens.length > 0 ? preferences.allergens.join(',') : undefined,
    diets: sendPrefs && preferences.diets.length > 0 ? preferences.diets.join(',') : undefined,
    favoriteCategories: coldStart && preferences.favoriteCategories.length > 0 ? preferences.favoriteCategories.join(',') : undefined,
    // On en demande plus pour compléter la liste après avoir retiré les produits écartés, en rupture ou à risque.
    k: String(Math.min(MAX_K, 2 * k + hidden.size)),
  });
  if (!list) throw new ApiError(503, 'reco_unavailable', 'Le service de recommandation ne répond pas');

  const wanted = list.items.filter((item) => !hidden.has(item.productId));
  const { rows } = await query<ProductRow>('SELECT * FROM product WHERE id = ANY($1)', [wanted.map((i) => i.productId)]);
  const products = new Map(rows.filter((row) => isSuggestible(row, preferences.allergens)).map((row) => [row.id, toApi(row)]));
  const items = wanted
    .filter((item) => products.has(item.productId))
    .slice(0, k)
    .map((item) => ({ product: products.get(item.productId)!, reason: item.reason.trim() }));

  // feature : celle du contrat, reprise dans les événements ; list : la liste demandée
  res.json({ requestId: list.requestId, feature: contractFeature(feature), list: feature, items });
});

// POST /api/me/dismissed-suggestions { feature, productId } : bouton « Ignorer » d'une suggestion
dismissedSuggestionsRouter.post('/', async (req, res) => {
  const villagerId = req.auth!.kind === 'villager' ? req.auth!.villagerId : '';
  const feature = readFeature(req.body?.feature);
  const productId = readProductId(req.body?.productId, true)!;
  const { rowCount } = await query('SELECT 1 FROM product WHERE id = $1', [productId]);
  if (!rowCount) throw notFound('product_not_found', `Produit ${productId} introuvable`, { productId });
  await query(
    `INSERT INTO suggestion_dismissal (villager_id, feature, product_id) VALUES ($1, $2, $3)
     ON CONFLICT DO NOTHING`,
    [villagerId, feature, productId],
  );
  res.status(204).end();
});
