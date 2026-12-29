// Suggestions de la boutique (issue #14), contre une fausse reco locale. Base migrée et seedée requise.
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.ts';
import { config } from '../src/config.ts';
import { pool } from '../src/db.ts';

const app = createApp();
const VILLAGER = 'V-0998';

let behaviour: 'normal' | 'slow' | 'down' | 'garbage' = 'normal';
const DEFAULT_ITEMS = [
  { productId: 'FS-0001', score: 0.9, reason: 'Dans 8 de vos 10 dernières commandes' },
  { productId: 'FS-9999', score: 0.8, reason: 'Produit inconnu du site' },
  { productId: 'FS-0002', score: 0.7, reason: '  ' },
  { productId: 'FS-0003', score: 0.6, reason: 'Populaire sur l\'île' },
];
let items = DEFAULT_ITEMS;
let lastUrl: URL;
let reco: Server;

beforeAll(async () => {
  reco = createServer(async (req, res) => {
    lastUrl = new URL(req.url ?? '/', 'http://reco');
    if (behaviour === 'down') {
      res.writeHead(503, { 'Content-Type': 'application/json' }).end('{"error":{"code":"service_unavailable","message":"down"}}');
      return;
    }
    if (behaviour === 'slow') await new Promise((resolve) => setTimeout(resolve, 500));
    const body = behaviour === 'garbage' ? '<html>' : JSON.stringify({
      requestId: 'req-1',
      feature: 'for_you',
      items,
    });
    if (!res.destroyed) res.writeHead(200, { 'Content-Type': 'application/json' }).end(body);
  });
  await new Promise<void>((resolve) => reco.listen(0, resolve));
  config.recoApiUrl = `http://localhost:${(reco.address() as AddressInfo).port}`;
  config.recoTimeoutMs = 200;
});

afterAll(async () => {
  reco.close();
  await pool.end();
});

beforeEach(async () => {
  behaviour = 'normal';
  items = DEFAULT_ITEMS;
  await pool.query('DELETE FROM suggestion_dismissal WHERE villager_id = $1', [VILLAGER]);
  await pool.query("UPDATE villager SET declared_allergens = '{}', declared_diets = '{}' WHERE id = $1", [VILLAGER]);
});

async function signedIn(personalization: boolean) {
  const agent = request.agent(app);
  await agent.post('/api/auth/villager').send({ villagerId: VILLAGER }).expect(200);
  await agent.put('/api/me/consents').send({ personalization, analytics: false }).expect(200);
  return agent;
}

describe('GET /api/recommendations', () => {
  it('renvoie chaque produit avec sa raison, sans les produits inconnus ni les raisons vides', async () => {
    const agent = await signedIn(true);
    const res = await agent.get('/api/recommendations?feature=for_you&k=5').expect(200);
    expect(res.body.requestId).toBe('req-1');
    expect(res.body.feature).toBe('for_you');
    expect(res.body.items.map((i: { product: { id: string } }) => i.product.id)).toEqual(['FS-0001', 'FS-0003']);
    expect(res.body.items[0].reason).toBe('Dans 8 de vos 10 dernières commandes');
    expect(res.body.items[0].product.priceBells).toBeTypeOf('number');
    expect(lastUrl.pathname).toBe('/reco/for-you');
    expect(lastUrl.searchParams.get('villager_id')).toBe(VILLAGER);
  });

  it('sans consentement, pas de suggestions personnalisées et pas d\'identifiant envoyé à la reco', async () => {
    const agent = await signedIn(false);
    const personal = await agent.get('/api/recommendations?feature=for_you').expect(422);
    expect(personal.body.error.code).toBe('consent_required');
    await agent.get('/api/recommendations?feature=trending').expect(200);
    expect(lastUrl.pathname).toBe('/reco/popular');
    expect(lastUrl.searchParams.has('villagerId')).toBe(false);
  });

  it('un visiteur non connecté reçoit les produits populaires', async () => {
    const res = await request(app).get('/api/recommendations?feature=trending&k=1').expect(200);
    expect(res.body.items).toHaveLength(1);
  });

  it.each(['down', 'slow', 'garbage'] as const)('reco %s : 503 reco_unavailable', async (mode) => {
    behaviour = mode;
    const res = await request(app).get('/api/recommendations?feature=trending').expect(503);
    expect(res.body.error.code).toBe('reco_unavailable');
  });

  it('refuse une feature ou un k invalide', async () => {
    const res = await request(app).get('/api/recommendations?feature=nope').expect(400);
    expect(res.body.error.code).toBe('invalid_parameter');
    await request(app).get('/api/recommendations?feature=trending&k=50').expect(400);
    await request(app).get('/api/recommendations?feature=similar').expect(400);
  });
});

describe('vos produits habituels', () => {
  it('liste usual : route /reco/usual, feature trending dans la réponse (contrat, section 4)', async () => {
    const agent = await signedIn(true);
    const res = await agent.get('/api/recommendations?feature=usual&k=3').expect(200);
    expect(lastUrl.pathname).toBe('/reco/usual');
    expect(lastUrl.searchParams.get('villager_id')).toBe(VILLAGER);
    expect(res.body).toMatchObject({ requestId: 'req-1', feature: 'trending', list: 'usual' });
  });

  it('demande le consentement de personnalisation', async () => {
    const agent = await signedIn(false);
    const res = await agent.get('/api/recommendations?feature=usual').expect(422);
    expect(res.body.error.code).toBe('consent_required');
    await request(app).get('/api/recommendations?feature=usual').expect(422);
  });

  it('un produit habituel ignoré reste dans les populaires', async () => {
    const agent = await signedIn(true);
    await agent.post('/api/me/dismissed-suggestions').send({ feature: 'usual', productId: 'FS-0001' }).expect(204);
    const usual = await agent.get('/api/recommendations?feature=usual').expect(200);
    expect(usual.body.items.map((i: { product: { id: string } }) => i.product.id)).not.toContain('FS-0001');
    const popular = await agent.get('/api/recommendations?feature=trending').expect(200);
    expect(popular.body.items[0].product.id).toBe('FS-0001');
  });
});

describe('produits jamais proposés', () => {
  const ids = (res: { body: { items: { product: { id: string } }[] } }) => res.body.items.map((i) => i.product.id);
  const reason = 'Même rayon (Boulangerie)';

  it('ni en rupture, ni avec un allergène déclaré, ni sans allergènes renseignés', async () => {
    // FS-0014 en rupture, FS-0001 contient du gluten, FS-0007 allergènes inconnus, FS-0013 contient du gluten
    items = ['FS-0014', 'FS-0001', 'FS-0007', 'FS-0013', 'FS-0016', 'FS-0003'].map((productId) => ({ productId, score: 1, reason }));
    await pool.query("UPDATE villager SET declared_allergens = '{milk}' WHERE id = $1", [VILLAGER]);
    const agent = await signedIn(false);
    const milk = await agent.get('/api/recommendations?feature=similar&productId=FS-0011&purpose=replace').expect(200);
    // FS-0016 (croissants) contient du lait : retiré ; FS-0007 inconnu : retiré
    expect(ids(milk)).toEqual(['FS-0001', 'FS-0013', 'FS-0003']);
    expect(lastUrl.searchParams.get('purpose')).toBe('replace');
    expect(lastUrl.searchParams.get('allergens')).toBe('milk');
    expect(lastUrl.searchParams.has('villagerId')).toBe(false);

    const anonymous = await request(app).get('/api/recommendations?feature=similar&productId=FS-0011').expect(200);
    expect(ids(anonymous)).toEqual(['FS-0001', 'FS-0007', 'FS-0013', 'FS-0016', 'FS-0003']);
  });

  it('le produit de départ n\'est jamais proposé', async () => {
    items = ['FS-0011', 'FS-0003'].map((productId) => ({ productId, score: 1, reason }));
    const res = await request(app).get('/api/recommendations?feature=similar&productId=FS-0011').expect(200);
    expect(ids(res)).toEqual(['FS-0003']);
  });
});

describe('POST /api/me/dismissed-suggestions', () => {
  it('un produit ignoré ne revient pas pour cette feature', async () => {
    const agent = await signedIn(true);
    await agent.post('/api/me/dismissed-suggestions').send({ feature: 'for_you', productId: 'FS-0001' }).expect(204);
    await agent.post('/api/me/dismissed-suggestions').send({ feature: 'for_you', productId: 'FS-0001' }).expect(204);
    const res = await agent.get('/api/recommendations?feature=for_you').expect(200);
    expect(res.body.items.map((i: { product: { id: string } }) => i.product.id)).toEqual(['FS-0003']);
    expect(lastUrl.searchParams.get('k')).toBe('11');
    const other = await agent.get('/api/recommendations?feature=trending').expect(200);
    expect(other.body.items[0].product.id).toBe('FS-0001');
  });

  it('demande une connexion et un produit connu', async () => {
    await request(app).post('/api/me/dismissed-suggestions').send({ feature: 'for_you', productId: 'FS-0001' }).expect(401);
    const agent = await signedIn(true);
    await agent.post('/api/me/dismissed-suggestions').send({ feature: 'for_you', productId: 'FS-9999' }).expect(404);
    await agent.post('/api/me/dismissed-suggestions').send({ feature: 'search_reorder', productId: 'FS-0001' }).expect(400);
  });
});
