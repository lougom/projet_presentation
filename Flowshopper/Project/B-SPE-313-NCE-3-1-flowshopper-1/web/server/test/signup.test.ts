// Inscription d'un nouveau villageois et suggestions cold start (issue #20), contre une fausse reco locale.
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.ts';
import { config } from '../src/config.ts';
import { pool } from '../src/db.ts';

const app = createApp();
const created: string[] = [];

// Fausse reco : garde l'adresse de chaque demande, renvoie deux produits au gluten et un sans
let calls: URL[] = [];
let reco: Server;

beforeAll(async () => {
  reco = createServer((req, res) => {
    calls.push(new URL(req.url ?? '/', 'http://reco'));
    res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({
      requestId: 'req-cold',
      feature: 'cold_start',
      items: [
        { productId: 'FS-0001', score: 0.9, reason: 'Populaire en Boulangerie, l\'une de vos catégories préférées' }, // gluten
        { productId: 'FS-0064', score: 0.8, reason: 'Populaire sur l\'île' }, // lait
        { productId: 'FS-0003', score: 0.7, reason: 'Populaire sur l\'île' }, // gluten
      ],
    }));
  });
  await new Promise<void>((resolve) => reco.listen(0, resolve));
  config.recoApiUrl = `http://localhost:${(reco.address() as AddressInfo).port}`;
  config.recoTimeoutMs = 500;
});

afterAll(async () => {
  await pool.query('DELETE FROM villager WHERE id = ANY($1)', [created]);
  reco.close();
  await pool.end();
});

async function signUp(displayName?: string) {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/signup').send(displayName === undefined ? {} : { displayName });
  if (res.status === 201) created.push(res.body.villagerId);
  return { agent, res };
}

describe('POST /api/auth/signup', () => {
  it('crée un villageois sans historique au format du contrat, et le connecte', async () => {
    const { agent, res } = await signUp('  Tom   Nook ');
    expect(res.status).toBe(201);
    expect(res.body.kind).toBe('villager');
    expect(res.body.villagerId).toMatch(/^V-\d{4,}$/);
    expect(Number(res.body.villagerId.slice(2))).toBeGreaterThanOrEqual(1001);
    expect(String(res.headers['set-cookie'])).toMatch(/fs_session=.*HttpOnly/);

    const me = await agent.get('/api/me').expect(200);
    expect(me.body.villager).toMatchObject({
      id: res.body.villagerId, displayName: 'Tom Nook', source: 'signup', onboardingDone: false, orderCount: 0,
      declaredDiets: [], declaredAllergens: [], favoriteCategories: [],
      consents: { personalization: false, analytics: false },
    });
  });

  it('le prénom est facultatif, et deux inscriptions ont deux identifiants qui se suivent', async () => {
    const first = (await signUp()).res.body.villagerId as string;
    const second = (await signUp('')).res.body.villagerId as string;
    expect(Number(second.slice(2))).toBe(Number(first.slice(2)) + 1);
  });

  it('on peut se reconnecter avec l’identifiant reçu', async () => {
    const id = (await signUp()).res.body.villagerId;
    const res = await request(app).post('/api/auth/villager').send({ villagerId: id.toLowerCase() });
    expect(res.status).toBe(200);
    expect(res.body.villagerId).toBe(id);
  });

  it.each([[{ displayName: 42 }], [{ displayName: 'x'.repeat(41) }]])('refuse un prénom invalide : %j', async (body) => {
    const res = await request(app).post('/api/auth/signup').send(body);
    expect(res.status).toBe(400);
    expect(res.body.error.details.parameter).toBe('displayName');
  });
});

describe('Terminé quand', () => {
  it('un compte neuf voit des suggestions qui respectent ses allergies', async () => {
    const { agent } = await signUp();
    await agent.put('/api/me/preferences').send({ allergens: ['gluten'], favoriteCategories: ['Bakery'] }).expect(200);

    calls = [];
    const res = await agent.get('/api/recommendations?feature=cold_start&k=5').expect(200);
    expect(res.body.feature).toBe('cold_start');
    expect(res.body.items.map((i: { product: { id: string } }) => i.product.id)).toEqual(['FS-0064']);

    // La reco reçoit seulement ce qui est déclaré, jamais l'identifiant (rien à stocker pour un cold start)
    const call = calls.at(-1)!;
    expect(call.pathname).toBe('/reco/cold-start');
    expect(call.searchParams.get('allergens')).toBe('gluten');
    // Paramètres en snake_case, comme l'API de Louis (#89)
    expect(call.searchParams.get('favorite_categories')).toBe('Bakery');
    expect(call.searchParams.has('villager_id')).toBe(false);
  });

  it('même avec le consentement personnalisation, le cold start part des préférences déclarées', async () => {
    const { agent } = await signUp();
    await agent.put('/api/me/consents').send({ personalization: true, analytics: false }).expect(200);
    await agent.put('/api/me/preferences').send({ allergens: ['milk'] }).expect(200);
    calls = [];
    const res = await agent.get('/api/recommendations?feature=cold_start&k=5').expect(200);
    expect(res.body.items.map((i: { product: { id: string } }) => i.product.id)).toEqual(['FS-0001', 'FS-0003']);
    expect(calls.at(-1)!.searchParams.get('allergens')).toBe('milk');
  });
});
