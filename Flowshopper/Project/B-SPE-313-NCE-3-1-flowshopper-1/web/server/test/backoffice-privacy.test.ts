// Back-office : ce que la reco reçoit sur un villageois (#32) et flux de données vers la reco (#33).
// Base migrée et seedée requise.
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.ts';
import { config } from '../src/config.ts';
import { pool } from '../src/db.ts';
import { pseudonymOf, villagerIdOf } from '../src/privacy/pseudonym.ts';

const app = createApp();
const VILLAGER = 'V-0042';
const inserted: string[] = [];

afterAll(async () => {
  await pool.query('DELETE FROM event WHERE id = ANY($1)', [inserted]);
  await pool.end();
});

async function staff(staffId: 'nook' | 'isabelle') {
  const agent = request.agent(app);
  await agent.post('/api/auth/staff').send({ staffId, password: config.staffPassword }).expect(200);
  return agent;
}

// Aucun identifiant de villageois dans ce que voit le back-office (les produits FS-xxxx sont permis)
const noVillagerId = (body: unknown) => expect(JSON.stringify(body)).not.toMatch(/V-S?\d{4}/);

describe('pseudonymes', () => {
  it('stables, différents d’un villageois à l’autre, et retrouvés seulement par le serveur', async () => {
    const p = pseudonymOf(VILLAGER);
    expect(p).toMatch(/^P-[0-9A-F]{10}$/);
    expect(pseudonymOf(VILLAGER)).toBe(p);
    expect(pseudonymOf('V-0043')).not.toBe(p);
    expect(p).not.toContain('0042');
    expect(await villagerIdOf(p)).toBe(VILLAGER);
    expect(await villagerIdOf('P-0000000000')).toBeNull();
  });
});

describe('vue d’un villageois (#32)', () => {
  it('un rôle sans droit ne voit pas cette vue : analyste, villageois et visiteur refusés', async () => {
    const pseudo = pseudonymOf(VILLAGER);
    expect((await request(app).get('/api/admin/villagers')).status).toBe(401);
    const villager = request.agent(app);
    await villager.post('/api/auth/villager').send({ villagerId: VILLAGER }).expect(200);
    expect((await villager.get(`/api/admin/villagers/${pseudo}`)).status).toBe(401);
    const analyst = await staff('isabelle');
    expect((await analyst.get('/api/admin/villagers')).status).toBe(403);
    expect((await analyst.get(`/api/admin/villagers/${pseudo}`)).status).toBe(403);
  });

  it('liste et recherche par pseudonyme, sans identifiant', async () => {
    const manager = await staff('nook');
    const list = (await manager.get('/api/admin/villagers').expect(200)).body;
    expect(list.items.length).toBeGreaterThan(0);
    for (const item of list.items) expect(item.pseudonym).toMatch(/^P-[0-9A-F]{10}$/);
    noVillagerId(list);

    const found = (await manager.get(`/api/admin/villagers?pseudonym=${pseudonymOf(VILLAGER).toLowerCase()}`).expect(200)).body;
    expect(found.items).toEqual([expect.objectContaining({ pseudonym: pseudonymOf(VILLAGER), source: 'history' })]);
    expect((await manager.get('/api/admin/villagers?pseudonym=P-FFFFFFFFFF').expect(200)).body.items).toEqual([]);
    expect((await manager.get('/api/admin/villagers?pseudonym=V-0042')).status).toBe(400);
  });

  it('achats, événements, préférences déclarées, consentements, et ce qui part vers la reco', async () => {
    const manager = await staff('nook');
    const { body } = await manager.get(`/api/admin/villagers/${pseudonymOf(VILLAGER)}`).expect(200);
    expect(body).toMatchObject({ pseudonym: pseudonymOf(VILLAGER), source: 'history', simulated: false });
    expect(body.reco).toMatchObject({ historyKnown: true, profileShared: body.consents.personalization });
    expect(body.preferences).toEqual({ diets: expect.any(Array), allergens: expect.any(Array), favoriteCategories: expect.any(Array) });
    expect(body.purchases.count).toBeGreaterThan(0);
    expect(body.purchases.latest[0].items[0]).toEqual({ productId: expect.stringMatching(/^FS-/), name: expect.any(String), quantity: expect.any(Number) });
    expect(body.events).toEqual({ byStatus: expect.any(Array), latest: expect.any(Array) });
    noVillagerId(body);
    expect(JSON.stringify(body)).not.toMatch(/"O-\d+/); // pas de numéro de commande de l'historique

    expect((await manager.get('/api/admin/villagers/P-FFFFFFFFFF')).status).toBe(404);
  });
});

describe('flux de données vers la reco (#33)', () => {
  it('un événement malformé envoyé volontairement apparaît dans les rejetés, avec la raison', async () => {
    const id = randomUUID();
    inserted.push(id);
    // Hors contrat : pas de payload.productId, champ en trop
    await request(app).post('/api/events').send({ events: [{
      id, type: 'product_viewed', purpose: 'personalization', occurredAt: new Date().toISOString(),
      villagerId: null, sessionId: randomUUID(), simulated: false, payload: { produit: 'FS-0001' },
    }] }).expect(202);

    const manager = await staff('nook');
    const { body } = await manager.get('/api/admin/data-flow?status=rejected').expect(200);
    expect(body.events[0]).toMatchObject({ id, type: 'product_viewed', reason: 'invalid_schema', fields: ['produit'], pseudonym: null });
    expect(body.last24h.rejected).toBeGreaterThan(0);
    noVillagerId(body);
  });

  it('envoyés et échoués, sous pseudonyme ; réservé au gérant', async () => {
    const id = `test33-${randomUUID()}`;
    inserted.push(id);
    await pool.query(
      `INSERT INTO event (id, type, purpose, villager_id, session_id, occurred_at, payload, simulated, status, attempts, last_error)
       VALUES ($1, 'product_viewed', 'personalization', $2, $3, now(), '{"productId":"FS-0001","source":"catalog"}', false, 'failed', 5, 'HTTP 503')`,
      [id, VILLAGER, randomUUID()],
    );
    const manager = await staff('nook');
    const failed = (await manager.get('/api/admin/data-flow?status=failed').expect(200)).body;
    expect(failed.events).toEqual(expect.arrayContaining([
      expect.objectContaining({ id, pseudonym: pseudonymOf(VILLAGER), attempts: 5, lastError: 'HTTP 503' }),
    ]));
    noVillagerId(failed);
    expect((await manager.get('/api/admin/data-flow?status=sent').expect(200)).body.status).toBe('sent');
    expect((await manager.get('/api/admin/data-flow?status=perdu')).status).toBe(400);
    expect((await (await staff('isabelle')).get('/api/admin/data-flow')).status).toBe(403);
  });
});
