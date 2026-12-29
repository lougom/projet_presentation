// Serveur HTTP du mock, sans dépendance : node:http suffit pour quelques routes GET et une route POST.
import { type IncomingMessage, type ServerResponse, createServer } from 'node:http';
import { type Mode, readMode } from './config.ts';
import { summarizeEvents } from './events.ts';
import type { Catalog, Villager } from './data.ts';
import { type Preferences, type Suggestion, coldStart, dontForget, forYou, popular, searchReorder, similar, usual } from './recommend.ts';

export interface MockOptions {
  catalog: Catalog;
  mode: Mode;
  slowDelayMs: number;
}

type Feature = 'trending' | 'dont_forget' | 'similar' | 'for_you' | 'cold_start' | 'search_reorder';

// Erreur au format commun : { "error": { "code", "message", "details" } }.
class MockError extends Error {
  status: number;
  code: string;
  details?: Record<string, unknown>;

  constructor(status: number, code: string, message: string, details?: Record<string, unknown>) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const invalid = (parameter: string, message: string) => new MockError(400, 'invalid_parameter', message, { parameter });

function readK(query: URLSearchParams): number {
  const raw = query.get('k');
  if (raw === null) return 5;
  const k = Number(raw);
  if (!Number.isInteger(k) || k < 1 || k > 20) throw invalid('k', 'k doit être un entier entre 1 et 20');
  return k;
}

function readVillager(catalog: Catalog, id: string | null, required: boolean): Villager | undefined {
  if (id === null || id === '') {
    if (required) throw invalid('villagerId', 'villagerId est obligatoire pour cette feature');
    return undefined;
  }
  if (!/^V-S?\d{4}$/.test(id)) throw invalid('villagerId', 'villagerId doit avoir la forme V-0001 (ou V-S0001 pour le simulateur)');
  const villager = catalog.villagers.get(id);
  // Comptes du simulateur de trafic (CONTRACT.md, section 6) : valides, sans historique ni préférences
  if (!villager && id.startsWith('V-S')) return { id, diets: [], allergens: [], favoriteCategories: [] };
  if (!villager) throw new MockError(404, 'villager_not_found', `Villageois ${id} inconnu`, { villagerId: id });
  return villager;
}

function readProduct(catalog: Catalog, id: string | null) {
  if (!id) throw invalid('productId', 'productId est obligatoire pour cette feature');
  if (!/^FS-\d{4}$/.test(id)) throw invalid('productId', 'productId doit avoir la forme FS-0001');
  const product = catalog.products.get(id);
  if (!product) throw new MockError(404, 'product_not_found', `Produit ${id} inconnu`, { productId: id });
  return product;
}

const csvList = (value: string | null) => (value ? value.split(',').filter(Boolean) : []);

// Villageois sans consentement ou nouveau : ses préférences arrivent dans la requête (CONTRACT.md, section 6).
function readPreferences(query: URLSearchParams, villager: Villager | undefined): Preferences {
  if (villager) return villager;
  return { diets: csvList(query.get('diets')), allergens: csvList(query.get('allergens')), favoriteCategories: csvList(query.get('favoriteCategories')) };
}

async function readJson(req: IncomingMessage): Promise<unknown> {
  let body = '';
  for await (const chunk of req) body += chunk;
  try {
    return JSON.parse(body);
  } catch {
    throw new MockError(400, 'invalid_json', 'Corps de requête JSON invalide');
  }
}

async function route(req: IncomingMessage, url: URL, catalog: Catalog): Promise<{ feature: Feature; items: Suggestion[] } | object> {
  const q = url.searchParams;
  // Le site parle comme l'API de Louis (villager_id, product_id…) : le mock accepte les deux écritures
  for (const [name, value] of [...q]) {
    const camel = name.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());
    if (camel !== name && !q.has(camel)) q.set(camel, value);
  }
  // « buy-again » chez Louis, « dont-forget » dans le mock : même liste
  const path = url.pathname === '/reco/buy-again' ? '/reco/dont-forget' : url.pathname;
  const key = `${req.method} ${path}`;

  // Écritures du site (CONTRACT.md, section 6) : profil d'un villageois inscrit ou modifié, oubli du profil, stock.
  // Le mock garde le profil en mémoire (un inscrit V-1001 devient connu), le reste est vérifié puis oublié.
  const villagerPath = /^\/villagers\/(V-\d{4})(\/profile)?$/.exec(url.pathname);
  if (villagerPath && req.method === 'PUT' && !villagerPath[2]) {
    const body = (await readJson(req)) as { diets?: unknown; allergens?: unknown; favoriteCategories?: unknown } | null;
    const list = (value: unknown, field: string) => {
      if (!Array.isArray(value) || !value.every((v) => typeof v === 'string')) throw invalid(field, `${field} est une liste de textes`);
      return value as string[];
    };
    catalog.villagers.set(villagerPath[1], {
      id: villagerPath[1],
      diets: list(body?.diets, 'diets'),
      allergens: list(body?.allergens, 'allergens'),
      favoriteCategories: list(body?.favoriteCategories, 'favoriteCategories'),
    });
    return NO_CONTENT;
  }
  if (villagerPath && req.method === 'DELETE' && villagerPath[2]) {
    const villager = catalog.villagers.get(villagerPath[1]);
    if (villager) catalog.villagers.set(villager.id, { id: villager.id, diets: [], allergens: [], favoriteCategories: [] });
    return NO_CONTENT;
  }
  if (villagerPath && req.method === 'DELETE' && !villagerPath[2]) {
    // Effacement (section 6) : profil, préférences et historique oubliés ; 404 si inconnu ou déjà effacé
    const id = villagerPath[1];
    if (!catalog.villagers.has(id)) throw new MockError(404, 'villager_not_found', `Villageois ${id} inconnu`, { villagerId: id });
    catalog.villagers.delete(id);
    catalog.purchases.delete(id);
    catalog.orders.delete(id);
    return NO_CONTENT;
  }
  if (req.method === 'PUT' && /^\/products\/FS-\d{4}\/availability$/.test(url.pathname)) return NO_CONTENT;

  switch (key) {
    case 'POST /events': {
      // Événements du site (CONTRACT.md, section 4) : vérifiés puis oubliés, réponse 202
      const events = ((await readJson(req)) as { events?: unknown } | null)?.events;
      if (!Array.isArray(events) || events.length === 0 || events.length > 100) {
        throw invalid('events', 'events est une liste de 1 à 100 événements');
      }
      return summarizeEvents(events, catalog.products);
    }
    case 'GET /health':
      return { status: 'ok' };
    case 'GET /reco/popular': {
      const villager = readVillager(catalog, q.get('villagerId'), false);
      return { feature: 'trending', items: popular(catalog, readPreferences(q, villager), readK(q)) };
    }
    case 'GET /reco/usual': {
      const villager = readVillager(catalog, q.get('villagerId'), true)!;
      return { feature: 'trending', items: usual(catalog, villager, readK(q)) };
    }
    case 'GET /reco/dont-forget': {
      const villager = readVillager(catalog, q.get('villagerId'), true)!;
      return { feature: 'dont_forget', items: dontForget(catalog, villager, readK(q)) };
    }
    case 'GET /reco/similar': {
      const product = readProduct(catalog, q.get('productId'));
      const villager = readVillager(catalog, q.get('villagerId'), false);
      const purpose = q.get('purpose') ?? 'similar';
      if (purpose !== 'similar' && purpose !== 'replace') throw invalid('purpose', 'purpose vaut similar ou replace');
      return { feature: 'similar', items: similar(catalog, product, readPreferences(q, villager), readK(q), purpose === 'replace') };
    }
    case 'GET /reco/for-you': {
      const villager = readVillager(catalog, q.get('villagerId'), true)!;
      return { feature: 'for_you', items: forYou(catalog, villager, readK(q)) };
    }
    case 'GET /reco/cold-start': {
      const villager = readVillager(catalog, q.get('villagerId'), false);
      return { feature: 'cold_start', items: coldStart(catalog, readPreferences(q, villager), readK(q)) };
    }
    case 'POST /reco/search-reorder': {
      const body = (await readJson(req)) as { villagerId?: unknown; query?: unknown; productIds?: unknown };
      // Corps en snake_case (villager_id, product_ids), comme le site ; l'écriture camelCase reste acceptée
      if (body && 'product_ids' in body) body.productIds = (body as { product_ids?: unknown }).product_ids;
      if (body && 'villager_id' in body) body.villagerId = (body as { villager_id?: unknown }).villager_id;
      if (typeof body?.query !== 'string' || body.query.trim() === '') throw invalid('query', 'query est obligatoire');
      if (!Array.isArray(body.productIds) || body.productIds.length > 100 || !body.productIds.every((id) => typeof id === 'string')) {
        throw invalid('productIds', 'productIds est une liste de 100 identifiants au plus');
      }
      const unknown = body.productIds.filter((id: string) => !catalog.products.has(id));
      if (unknown.length > 0) throw new MockError(404, 'product_not_found', 'Produits inconnus', { productIds: unknown });
      const villager = readVillager(catalog, typeof body.villagerId === 'string' ? body.villagerId : null, false);
      return { feature: 'search_reorder', items: searchReorder(catalog, villager, body.productIds) };
    }
    default:
      throw new MockError(404, 'route_not_found', `Route inconnue : ${key}`);
  }
}

const NO_CONTENT = { noContent: true } as const;

function send(res: ServerResponse, status: number, body: unknown) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

export function createMockServer({ catalog, mode, slowDelayMs }: MockOptions) {
  return createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://mock');
    // Un test peut forcer le mode pour une seule requête, sans relancer le mock.
    const header = req.headers['x-mock-reco-mode'];
    const current = typeof header === 'string' ? readMode(header) : mode;

    try {
      if (current === 'down') {
        throw new MockError(503, 'service_unavailable', 'Le service de recommandation est indisponible (mock en mode down)');
      }
      if (current === 'slow') await new Promise((resolve) => setTimeout(resolve, slowDelayMs));
      const result = await route(req, url, catalog);
      if (result === NO_CONTENT) {
        res.writeHead(204).end();
        return;
      }
      // Format de l'API de Louis (CONTRACT.md, section 5) : une liste [{ product_id, score, reason }], la meilleure d'abord
      const body = 'items' in result
        ? (result.items as Suggestion[]).map(({ productId, score, reason }) => ({ product_id: productId, score, reason }))
        : result;
      send(res, 'rejected' in result ? 202 : 200, body);
    } catch (err) {
      if (err instanceof MockError) {
        send(res, err.status, { error: { code: err.code, message: err.message, ...(err.details && { details: err.details }) } });
      } else {
        console.error(err);
        send(res, 500, { error: { code: 'internal_error', message: 'Erreur interne du mock' } });
      }
    }
  });
}
