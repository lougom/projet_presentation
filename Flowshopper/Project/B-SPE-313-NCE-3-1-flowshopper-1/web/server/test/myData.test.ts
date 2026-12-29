// « Mes données » et effacement (issue #29), contre une fausse reco locale. Base migrée et seedée requise.
import { randomUUID } from 'node:crypto';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.ts';
import { config } from '../src/config.ts';
import { pool, query } from '../src/db.ts';
import { retryErasures } from '../src/privacy/erasure.ts';

const app = createApp();
const SESSION = randomUUID();

// Fausse reco : répond selon `recoStatus` et garde les DELETE reçus
let recoStatus = 204;
let deletes: string[] = [];
let reco: Server;
const created: string[] = [];

beforeAll(async () => {
  reco = createServer((req, res) => {
    if (req.method === 'DELETE' && /^\/villagers\/V-\d+$/.test(req.url ?? '')) deletes.push(req.url!);
    req.resume();
    res.writeHead(req.method === 'DELETE' ? recoStatus : 204).end();
  });
  await new Promise<void>((resolve) => reco.listen(0, resolve));
  config.recoApiUrl = `http://localhost:${(reco.address() as AddressInfo).port}`;
  config.recoTimeoutMs = 500;
});

afterAll(async () => {
  await query('DELETE FROM villager_erasure WHERE villager_id = ANY($1)', [created]);
  await query('DELETE FROM customer_order WHERE villager_id IS NULL AND id LIKE $1', ['O-S-test29-%']);
  await query('DELETE FROM villager WHERE id = ANY($1)', [created]);
  reco.close();
  await pool.end();
});

beforeEach(() => {
  recoStatus = 204;
  deletes = [];
});

// Un villageois inscrit avec un peu de tout : consentements, préférences, panier, événements, une commande payée
async function villagerWithData() {
  const agent = request.agent(app);
  const { body } = await agent.post('/api/auth/signup').send({ displayName: 'Tortimer' }).expect(201);
  const id = body.villagerId as string;
  created.push(id);
  await agent.put('/api/me/consents').send({ personalization: true, analytics: true }).expect(200);
  await agent.put('/api/me/preferences').send({ allergens: ['nuts'], diets: ['vegetarian'] }).expect(200);
  await agent.put('/api/me/cart/items/FS-0001').send({ quantity: 2 }).expect(200);
  await agent.post('/api/events').send({ events: [{
    id: randomUUID(), type: 'product_viewed', purpose: 'personalization', occurredAt: new Date().toISOString(),
    villagerId: id, sessionId: SESSION, simulated: false, payload: { productId: 'FS-0001', source: 'catalog' },
  }] }).expect(202);
  const orderId = `O-S-test29-${randomUUID()}`;
  await query(
    "INSERT INTO customer_order (id, villager_id, source, status, total_bells, paid_at) VALUES ($1, $2, 'site', 'paid', 346, now())",
    [orderId, id],
  );
  deletes = [];
  return { agent, id, orderId };
}

describe('GET /api/me/data', () => {
  it('demande une connexion', async () => {
    expect((await request(app).get('/api/me/data')).status).toBe(401);
  });

  it('montre le profil, les préférences, les consentements, le panier, les commandes et les événements', async () => {
    const { agent, id } = await villagerWithData();
    const res = await agent.get('/api/me/data').expect(200);
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.body.profile).toMatchObject({ id, displayName: 'Tortimer', source: 'signup' });
    expect(res.body.preferences).toMatchObject({ allergens: ['nuts'], diets: ['vegetarian'] });
    expect(res.body.consents.map((c: { purpose: string; granted: boolean }) => [c.purpose, c.granted])).toEqual(
      expect.arrayContaining([['personalization', true], ['analytics', true]]),
    );
    expect(res.body.cart).toEqual([expect.objectContaining({ productId: 'FS-0001', quantity: 2 })]);
    expect(res.body.orders.count).toBe(1);
    expect(res.body.events.total).toBeGreaterThanOrEqual(1);
    expect(res.body.events.items[0]).toMatchObject({ type: 'product_viewed', purpose: 'personalization' });
  });

  it('?download=1 renvoie un fichier JSON à garder', async () => {
    const { agent, id } = await villagerWithData();
    const res = await agent.get('/api/me/data?download=1').expect(200);
    expect(res.headers['content-disposition']).toBe(`attachment; filename="flowshopper-${id}.json"`);
  });
});

describe('DELETE /api/me/data', () => {
  it("n'efface rien sans confirmation explicite", async () => {
    const { agent, id } = await villagerWithData();
    const res = await agent.delete('/api/me/data').send({});
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('confirmation_required');
    expect((await query('SELECT 1 FROM villager WHERE id = $1', [id])).rowCount).toBe(1);
  });

  it('Terminé quand : après effacement, les événements ont disparu des deux côtés', async () => {
    const { agent, id, orderId } = await villagerWithData();
    const res = await agent.delete('/api/me/data').send({ confirm: true }).expect(200);
    expect(res.body).toEqual({ villagerId: id, erased: true, recoConfirmed: true });

    // Côté site : plus rien de lié au villageois
    for (const table of ['villager', 'consent', 'cart_item', 'event', 'session'] as const) {
      const column = table === 'villager' ? 'id' : 'villager_id';
      expect((await query(`SELECT 1 FROM ${table} WHERE ${column} = $1`, [id])).rowCount, table).toBe(0);
    }
    // La commande reste pour la comptabilité, sans lien avec le profil
    const { rows: [order] } = await query('SELECT villager_id, status FROM customer_order WHERE id = $1', [orderId]);
    expect(order).toEqual({ villager_id: null, status: 'paid' });
    // Côté reco : DELETE /villagers/{id} (contrat, section 6), confirmé
    expect(deletes).toEqual([`/villagers/${id}`]);
    const { rows: [erasure] } = await query('SELECT confirmed_at FROM villager_erasure WHERE villager_id = $1', [id]);
    expect(erasure.confirmed_at).not.toBeNull();

    // La session est coupée : l'ancien cookie ne connecte plus personne
    expect((await agent.get('/api/me')).status).toBe(401);
  });

  it('reco injoignable : effacé côté site tout de suite, demande réessayée et visible dans le back-office', async () => {
    const { agent, id } = await villagerWithData();
    recoStatus = 503;
    const res = await agent.delete('/api/me/data').send({ confirm: true }).expect(200);
    expect(res.body.recoConfirmed).toBe(false);
    expect((await query('SELECT 1 FROM villager WHERE id = $1', [id])).rowCount).toBe(0);

    const staff = request.agent(app);
    await staff.post('/api/auth/staff').send({ staffId: 'isabelle', password: config.staffPassword }).expect(200);
    const pending = await staff.get('/api/admin/erasures').expect(200);
    expect(pending.body.items).toEqual(expect.arrayContaining([expect.objectContaining({ villagerId: id, attempts: 1, lastError: 'HTTP 503' })]));
    expect((await request(app).get('/api/admin/erasures')).status).toBe(401);

    // La reco revient : la tentative suivante confirme (heure de l'essai avancée pour le test)
    recoStatus = 204;
    await query('UPDATE villager_erasure SET next_attempt_at = now() WHERE villager_id = $1', [id]);
    await retryErasures();
    const after = await staff.get('/api/admin/erasures').expect(200);
    expect(after.body.items.some((e: { villagerId: string }) => e.villagerId === id)).toBe(false);
  });

  it('404 de la reco (déjà inconnu) compte comme un effacement confirmé', async () => {
    const { agent } = await villagerWithData();
    recoStatus = 404;
    expect((await agent.delete('/api/me/data').send({ confirm: true }).expect(200)).body.recoConfirmed).toBe(true);
  });
});
