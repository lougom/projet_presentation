// Valide les réponses du mock contre les schémas du contrat (contract/schemas/).
// RECO_API_URL=http://... lance les mêmes tests contre la vraie API de Louis (CONTRACT.md, section 8).
import { readFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { Ajv2020 } from 'ajv/dist/2020.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { loadCatalog } from '../src/data.ts';
import { createMockServer } from '../src/server.ts';

const root = path.resolve(import.meta.dirname, '../../..');
const schema = (name: string) => JSON.parse(readFileSync(path.join(root, 'contract/schemas', name), 'utf8'));

const ajv = new Ajv2020({ allErrors: true, formats: { uuid: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i } });
const validSuggestions = ajv.compile(schema('reco-suggestions.schema.json'));
const validError = ajv.compile(schema('error.schema.json'));

const catalog = loadCatalog(path.join(root, 'data'));
const server = createMockServer({ catalog, mode: 'normal', slowDelayMs: 300 });
let baseUrl = process.env.RECO_API_URL ?? '';
// Contre la vraie API : ses erreurs suivent CONTRACT.md section 5 (422 pour un paramètre invalide,
// { detail } comme corps, effacement toujours 204) ; le site ne lit que le statut.
const realApi = !!process.env.RECO_API_URL;

beforeAll(async () => {
  if (baseUrl) return;
  await new Promise<void>((resolve) => server.listen(0, resolve));
  baseUrl = `http://localhost:${(server.address() as AddressInfo).port}`;
});
afterAll(() => server.close());

const get = (route: string, headers: Record<string, string> = {}) => fetch(`${baseUrl}${route}`, { headers });
const post = (route: string, body: unknown) =>
  fetch(`${baseUrl}${route}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

// Réponse au format de la section 5 : une liste [{ product_id, score, reason }]
async function expectSuggestions(res: Response) {
  const body = await res.json();
  expect(res.status).toBe(200);
  expect(validSuggestions(body), JSON.stringify(validSuggestions.errors)).toBe(true);
  const items = (body as { product_id: string; score: number; reason: string }[]).map((i) => ({ productId: i.product_id, score: i.score, reason: i.reason }));
  return { items };
}

async function expectError(res: Response, status: number, code: string) {
  const body = await res.json();
  if (realApi) {
    expect(res.status).toBe(status === 400 ? 422 : status);
    expect(body.detail, 'une erreur explicite, avec sa raison').toBeTruthy();
    return;
  }
  expect(res.status).toBe(status);
  expect(validError(body), JSON.stringify(validError.errors)).toBe(true);
  expect(body.error.code).toBe(code);
}

describe('les 5 features et la recherche, au format du contrat', () => {
  it.each([
    ['/reco/popular?k=5'],
    ['/reco/usual?villager_id=V-0010&k=5'],
    ['/reco/buy-again?villager_id=V-0010&k=5'],
    ['/reco/similar?product_id=FS-0001&k=5'],
    ['/reco/similar?product_id=FS-0001&k=3&purpose=replace'],
    ['/reco/for-you?villager_id=V-0010&k=5'],
    ['/reco/cold-start?villager_id=V-0023&k=5'],
    ['/reco/cold-start?allergens=gluten&favorite_categories=Bakery&k=3'],
  ])('%s', async (route) => {
    const { items } = await expectSuggestions(await get(route));
    expect(items.length).toBeGreaterThan(0);
    expect(items.length).toBeLessThanOrEqual(Number(new URL(route, 'http://x').searchParams.get('k')));
  });

  it('réordonne une recherche sans perdre de résultat', async () => {
    const productIds = ['FS-0001', 'FS-0002', 'FS-0081', 'FS-0100'];
    const { items } = await expectSuggestions(await post('/reco/search-reorder', { villager_id: 'V-0003', query: 'pain', product_ids: productIds }));
    expect(items.map((i) => i.productId).sort()).toEqual([...productIds].sort());
  });

  it('donne une raison à chaque suggestion', async () => {
    const { items } = await expectSuggestions(await get('/reco/usual?villager_id=V-0003&k=3'));
    expect(items.every((i) => i.reason.trim().length > 0)).toBe(true);
  });
});

describe('sécurité des suggestions (CONTRACT.md, sections 3 et 6)', () => {
  const allergic = [...catalog.villagers.values()].filter((v) => v.allergens.length > 0).slice(0, 15);

  it.each(['popular', 'usual', 'buy-again', 'for-you', 'cold-start'])('%s ne propose jamais un allergène déclaré ni inconnu', async (feature) => {
    for (const villager of allergic) {
      const { items } = await expectSuggestions(await get(`/reco/${feature}?villager_id=${villager.id}&k=20`));
      for (const { productId } of items) {
        const product = catalog.products.get(productId)!;
        if (!['Food', 'Beverages', 'Baby'].includes(product.category)) continue;
        expect(product.allergens, `${productId} pour ${villager.id}`).not.toBeNull();
        expect(product.allergens!.filter((a) => villager.allergens.includes(a))).toEqual([]);
      }
    }
  });

  it('ne propose jamais un produit en rupture', async () => {
    const { items } = await expectSuggestions(await get('/reco/popular?k=20'));
    for (const { productId } of items) expect(catalog.products.get(productId)!.stock).toBeGreaterThan(0);
  });

  it('ne propose pas le même produit dans une autre taille', async () => {
    const { items } = await expectSuggestions(await get('/reco/similar?product_id=FS-0016&k=20'));
    expect(items.map((i) => i.productId)).not.toContain('FS-0017');
  });
});

// Le mock garde aussi son ancienne écriture (camelCase, /reco/dont-forget)
describe.skipIf(!!process.env.RECO_API_URL)('ancienne écriture du mock', () => {
  it('accepte villagerId et /reco/dont-forget', async () => {
    const { items } = await expectSuggestions(await get('/reco/dont-forget?villagerId=V-0978&k=3'));
    expect(items.length).toBeGreaterThan(0);
  });
});

// Comptes du simulateur de trafic (issue #27) : valides, sans historique
describe('comptes du simulateur V-S0001…', () => {
  it('sont acceptés, sans historique : listes personnelles vides, populaires remplis', async () => {
    const { items: usual } = await expectSuggestions(await get('/reco/usual?villager_id=V-S0001&k=5'));
    expect(usual).toEqual([]);
    const { items: popular } = await expectSuggestions(await get('/reco/popular?villager_id=V-S0001&k=5'));
    expect(popular.length).toBeGreaterThan(0);
  });
});

// Erreurs du mock (format commun du site) ; l'API de Louis renvoie ceux de FastAPI (section 5) : seul le statut compte pour le site
describe.skipIf(!!process.env.RECO_API_URL)('erreurs avec un motif explicite', () => {
  it.each([
    ['/reco/popular?k=50', 400, 'invalid_parameter'],
    ['/reco/usual', 400, 'invalid_parameter'],
    ['/reco/usual?villagerId=abc', 400, 'invalid_parameter'],
    ['/reco/usual?villagerId=V-9999', 404, 'villager_not_found'],
    ['/reco/similar?productId=FS-9999', 404, 'product_not_found'],
    ['/reco/similar?productId=FS-0001&purpose=autre', 400, 'invalid_parameter'],
    ['/reco/inconnue', 404, 'route_not_found'],
  ])('%s → %i %s', async (route, status, code) => {
    await expectError(await get(route), status, code);
  });

  it('refuse une recherche sans requête', async () => {
    await expectError(await post('/reco/search-reorder', { productIds: [] }), 400, 'invalid_parameter');
  });
});

// Les modes ne concernent que le mock.
describe.skipIf(!!process.env.RECO_API_URL)('modes du mock', () => {
  it('down : 503 service_unavailable', async () => {
    await expectError(await get('/reco/popular', { 'x-mock-reco-mode': 'down' }), 503, 'service_unavailable');
  });

  it('slow : répond, mais après le délai', async () => {
    const start = Date.now();
    await expectSuggestions(await get('/reco/popular?k=3', { 'x-mock-reco-mode': 'slow' }));
    expect(Date.now() - start).toBeGreaterThanOrEqual(300);
  });
});

describe('écritures du site (section 6)', () => {
  const put = (route: string, body: unknown) =>
    fetch(`${baseUrl}${route}`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

  it('un villageois inscrit (PUT /villagers/{id}) devient connu, et ses allergies sont respectées', async () => {
    const res = await put('/villagers/V-1999', {
      diets: [], allergens: ['gluten'], favoriteCategories: ['Bakery'], suggestionCount: 5, source: 'signup', updatedAt: new Date().toISOString(),
    });
    expect(res.status).toBe(204);
    const body = await expectSuggestions(await get('/reco/cold-start?villager_id=V-1999&k=10'));
    for (const item of body.items) {
      const allergens = catalog.products.get(item.productId)!.allergens;
      expect(allergens === null || allergens.includes('gluten')).toBe(false);
    }
  });

  it('DELETE /villagers/{id}/profile et PUT /products/{id}/availability répondent 204', async () => {
    expect((await fetch(`${baseUrl}/villagers/V-1999/profile`, { method: 'DELETE' })).status).toBe(204);
    expect((await put('/products/FS-0001/availability', { available: false, stock: 0, updatedAt: new Date().toISOString() })).status).toBe(204);
  });

  it('refuse un profil mal formé', async () => {
    await expectError(await put('/villagers/V-1999', { diets: 'vegan' }), 400, 'invalid_parameter');
  });
});

describe('effacement (section 6)', () => {
  it('DELETE /villagers/{id} efface le villageois et son historique, puis 404 s’il est déjà effacé', async () => {
    await expectSuggestions(await get('/reco/usual?villager_id=V-0777&k=3'));
    expect((await fetch(`${baseUrl}/villagers/V-0777`, { method: 'DELETE' })).status).toBe(204);
    await expectError(await get('/reco/usual?villager_id=V-0777&k=3'), 404, 'villager_not_found');
    const again = await fetch(`${baseUrl}/villagers/V-0777`, { method: 'DELETE' });
    // Vraie API : effacer deux fois est aussi un succès (204) ; le mock répond 404
    if (realApi) expect(again.status).toBe(204);
    else await expectError(again, 404, 'villager_not_found');
  });
});
