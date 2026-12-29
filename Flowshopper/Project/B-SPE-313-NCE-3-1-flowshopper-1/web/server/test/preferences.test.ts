// Préférences déclarées (issue #18), contre une fausse reco locale. Base migrée et seedée requise.
import { createServer, type IncomingMessage, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.ts';
import { config } from '../src/config.ts';
import { pool } from '../src/db.ts';

const app = createApp();
const VILLAGER = 'V-0993';

// Fausse reco : garde les PUT de profil reçus, renvoie des suggestions dont deux contiennent du gluten
let profiles: { url: string; body: Record<string, unknown> }[] = [];
let reco: Server;
const readBody = (req: IncomingMessage) => new Promise<string>((resolve) => {
  let data = '';
  req.on('data', (chunk) => { data += chunk; });
  req.on('end', () => resolve(data));
});

let saved: { declared_diets: string[]; declared_allergens: string[]; favorite_categories: string[]; display_prefs: object; onboarding_done: boolean };

beforeAll(async () => {
  reco = createServer(async (req, res) => {
    const body = await readBody(req);
    if (req.method === 'PUT' && req.url?.startsWith('/villagers/')) {
      profiles.push({ url: req.url, body: JSON.parse(body) });
      res.writeHead(204).end();
      return;
    }
    res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({
      requestId: 'req-prefs',
      feature: 'trending',
      items: [
        { productId: 'FS-0001', score: 0.9, reason: 'Populaire sur l\'île' }, // gluten
        { productId: 'FS-0064', score: 0.8, reason: 'Populaire sur l\'île' }, // lait
        { productId: 'FS-0003', score: 0.7, reason: 'Populaire sur l\'île' }, // gluten
      ],
    }));
  });
  await new Promise<void>((resolve) => reco.listen(0, resolve));
  config.recoApiUrl = `http://localhost:${(reco.address() as AddressInfo).port}`;
  config.recoTimeoutMs = 500;
  ({ rows: [saved] } = await pool.query('SELECT declared_diets, declared_allergens, favorite_categories, display_prefs, onboarding_done FROM villager WHERE id = $1', [VILLAGER]));
});

afterAll(async () => {
  await pool.query(
    'UPDATE villager SET declared_diets = $2, declared_allergens = $3, favorite_categories = $4, display_prefs = $5, onboarding_done = $6 WHERE id = $1',
    [VILLAGER, saved.declared_diets, saved.declared_allergens, saved.favorite_categories, saved.display_prefs, saved.onboarding_done],
  );
  await pool.query('DELETE FROM consent WHERE villager_id = $1', [VILLAGER]);
  reco.close();
  await pool.end();
});

beforeEach(() => {
  profiles = [];
});

async function signedIn(personalization: boolean) {
  const agent = request.agent(app);
  await agent.post('/api/auth/villager').send({ villagerId: VILLAGER }).expect(200);
  await agent.put('/api/me/consents').send({ personalization, analytics: false }).expect(200);
  profiles = []; // l'accord de la personnalisation envoie déjà le profil (#21) : on ne compte que la suite
  return agent;
}

describe('/api/me/preferences', () => {
  it('demande une connexion', async () => {
    expect((await request(app).get('/api/me/preferences')).status).toBe(401);
    expect((await request(app).put('/api/me/preferences').send({})).status).toBe(401);
  });

  it('tout est facultatif : un envoi vide efface les choix et marque le premier passage comme fait', async () => {
    const agent = await signedIn(false);
    await pool.query('UPDATE villager SET onboarding_done = false WHERE id = $1', [VILLAGER]);
    const res = await agent.put('/api/me/preferences').send({}).expect(200);
    expect(res.body).toMatchObject({
      diets: [], allergens: [], favoriteCategories: [], suggestionCount: 5,
      display: { largeText: false, largeTargets: false, highContrast: false, reducedMotion: false, textSize: 100 }, onboardingDone: true,
    });
  });

  it('enregistre ce qui est déclaré, sans doublon, et le relit', async () => {
    const agent = await signedIn(false);
    await agent.put('/api/me/preferences').send({
      diets: ['vegetarian'], allergens: ['nuts', 'milk', 'nuts'], favoriteCategories: ['Bakery'],
      suggestionCount: 3, display: { largeText: true, largeTargets: false },
    }).expect(200);
    const res = await agent.get('/api/me/preferences').expect(200);
    expect(res.body).toEqual({
      diets: ['vegetarian'], allergens: ['nuts', 'milk'], favoriteCategories: ['Bakery'], suggestionCount: 3,
      display: { largeText: true, largeTargets: false, highContrast: false, reducedMotion: false, textSize: 125 }, onboardingDone: true,
    });
    // Visible aussi dans GET /api/me (page profil)
    const me = await agent.get('/api/me').expect(200);
    expect(me.body.villager.declaredAllergens).toEqual(['nuts', 'milk']);
  });

  it.each([
    [{ allergens: ['lupin'] }, 'allergens'],
    [{ diets: 'vegan' }, 'diets'],
    [{ favoriteCategories: ['Pet Care'] }, 'favoriteCategories'],
    [{ suggestionCount: 4 }, 'suggestionCount'],
    [{ display: { largeText: 'oui' } }, 'display'],
  ])('refuse une valeur hors du contrat : %j', async (body, parameter) => {
    const agent = await signedIn(false);
    const res = await agent.put('/api/me/preferences').send(body);
    expect(res.status).toBe(400);
    expect(res.body.error.details.parameter).toBe(parameter);
  });
});

describe('envoi à la reco', () => {
  it('avec le consentement personnalisation : le profil déclaré part, et rien d’autre', async () => {
    const agent = await signedIn(true);
    const res = await agent.put('/api/me/preferences').send({
      diets: ['vegan'], allergens: ['peanuts'], favoriteCategories: ['Pantry'], display: { largeText: true },
    }).expect(200);
    expect(res.body.sentToReco).toBe(true);
    expect(profiles).toHaveLength(1);
    expect(profiles[0].url).toBe(`/villagers/${VILLAGER}`);
    const { updatedAt, ...body } = profiles[0].body;
    expect(body).toEqual({ diets: ['vegan'], allergens: ['peanuts'], favoriteCategories: ['Pantry'], suggestionCount: 5, source: 'history' });
    expect(Date.parse(updatedAt as string)).not.toBeNaN();
    // Les besoins d'affichage restent sur le site
    expect(JSON.stringify(profiles[0].body)).not.toContain('largeText');
  });

  it('sans consentement : aucun profil envoyé', async () => {
    const agent = await signedIn(false);
    const res = await agent.put('/api/me/preferences').send({ allergens: ['peanuts'] }).expect(200);
    expect(res.body.sentToReco).toBe(false);
    expect(profiles).toHaveLength(0);
  });
});

describe('Terminé quand', () => {
  it('une allergie déclarée est transmise et respectée par les suggestions', async () => {
    const agent = await signedIn(false);
    const before = await agent.get('/api/recommendations?feature=trending&k=5').expect(200);
    expect(before.body.items.map((i: { product: { id: string } }) => i.product.id)).toContain('FS-0001');

    await agent.put('/api/me/preferences').send({ allergens: ['gluten'] }).expect(200);
    const after = await agent.get('/api/recommendations?feature=trending&k=5').expect(200);
    expect(after.body.items.map((i: { product: { id: string } }) => i.product.id)).toEqual(['FS-0064']);
  });
});

// Issue #28 : panneau « Affichage », sans toucher aux régimes ni au premier passage
describe('PUT /api/me/preferences/display', () => {
  it("enregistre l'affichage seul et transmet le nombre de suggestions à la reco", async () => {
    const agent = await signedIn(true);
    await agent.put('/api/me/preferences').send({ allergens: ['milk'] }).expect(200);
    await pool.query('UPDATE villager SET onboarding_done = false WHERE id = $1', [VILLAGER]);
    profiles.length = 0;

    const res = await agent.put('/api/me/preferences/display').send({
      suggestionCount: 3, display: { textSize: 200, highContrast: true, reducedMotion: true },
    }).expect(200);
    expect(res.body).toEqual({
      suggestionCount: 3,
      display: { largeText: true, largeTargets: false, highContrast: true, reducedMotion: true, textSize: 200 },
      sentToReco: true,
    });
    expect(profiles[0].body).toMatchObject({ allergens: ['milk'], suggestionCount: 3 });
    expect(JSON.stringify(profiles[0].body)).not.toContain('highContrast');

    const prefs = await agent.get('/api/me/preferences').expect(200);
    expect(prefs.body).toMatchObject({ allergens: ['milk'], suggestionCount: 3, onboardingDone: false });
    const me = await agent.get('/api/me').expect(200);
    expect(me.body.villager.displayPrefs).toMatchObject({ suggestionCount: 3, largeText: true, textSize: 200, highContrast: true });
  });

  it('refuse un réglage inconnu ou mal formé', async () => {
    const agent = await signedIn(false);
    expect((await agent.put('/api/me/preferences/display').send({ display: { highContrast: 1 } })).status).toBe(400);
    expect((await agent.put('/api/me/preferences/display').send({ suggestionCount: 7 })).status).toBe(400);
    expect((await agent.put('/api/me/preferences/display').send({ display: { textSize: 300 } })).status).toBe(400);
    expect((await request(app).put('/api/me/preferences/display').send({})).status).toBe(401);
  });
});
