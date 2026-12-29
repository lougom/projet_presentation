// Réception des événements du navigateur (issue #7). Base migrée et seedée requise.
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.ts';
import { pool, query } from '../src/db.ts';

const app = createApp();
afterAll(() => pool.end());

beforeEach(async () => {
  await query('TRUNCATE event');
  await query("DELETE FROM consent WHERE villager_id IN ('V-0042', 'V-0001')");
});

const sessionId = randomUUID();
const event = (overrides: Record<string, unknown> = {}) => ({
  id: randomUUID(),
  type: 'product_viewed',
  purpose: 'personalization',
  occurredAt: new Date().toISOString(),
  villagerId: 'V-0042',
  sessionId,
  simulated: false,
  payload: { productId: 'FS-0001', source: 'catalog' },
  ...overrides,
});

// Villageois connecté avec les consentements demandés
async function signedIn(villagerId = 'V-0042', consents = { personalization: true, analytics: true }) {
  const agent = request.agent(app);
  await agent.post('/api/auth/villager').send({ villagerId }).expect(200);
  await agent.put('/api/me/consents').send(consents).expect(200);
  return agent;
}

const stored = async (id: string) =>
  (await query('SELECT status, reject_reason, villager_id, next_attempt_at FROM event WHERE id = $1', [id])).rows[0];

describe('POST /api/events', () => {
  it('accepte un lot valide et le stocke, prêt à partir vers la reco', async () => {
    const agent = await signedIn();
    const viewed = event();
    const page = event({ type: 'page_viewed', purpose: 'analytics', payload: { page: 'product' } });
    const res = await agent.post('/api/events').send({ events: [viewed, page] });
    expect(res.status).toBe(202);
    expect(res.body).toEqual({ accepted: 2, rejected: [] });
    expect(await stored(viewed.id)).toMatchObject({ status: 'accepted', villager_id: 'V-0042' });
    expect((await stored(viewed.id)).next_attempt_at).not.toBeNull();
    // analytics : gardé par le site, jamais envoyé à la reco
    expect((await stored(page.id)).next_attempt_at).toBeNull();
  });

  it('accepte le lot envoyé par sendBeacon en text/plain', async () => {
    const agent = await signedIn();
    const e = event();
    const res = await agent.post('/api/events').set('Content-Type', 'text/plain').send(JSON.stringify({ events: [e] }));
    expect(res.status).toBe(202);
    expect(res.body.accepted).toBe(1);
  });

  it("ignore un doublon (même id renvoyé après une coupure réseau)", async () => {
    const agent = await signedIn();
    const e = event();
    await agent.post('/api/events').send({ events: [e] }).expect(202);
    const res = await agent.post('/api/events').send({ events: [e] }).expect(202);
    expect(res.body).toEqual({ accepted: 1, rejected: [] });
    const { rows } = await query('SELECT count(*)::int AS n FROM event WHERE id = $1', [e.id]);
    expect(rows[0].n).toBe(1);
  });

  it('rejette ce qui ne respecte pas le contrat, et garde le rejet avec sa raison', async () => {
    const agent = await signedIn();
    const cases = {
      invalid_schema: event({ payload: { productId: 'FS-0001' } }), // source manquante
      unknown_type: event({ type: 'product_liked' }),
      unknown_product: event({ payload: { productId: 'FS-9999', source: 'catalog' } }),
      too_old: event({ occurredAt: new Date(Date.now() - 8 * 24 * 3600 * 1000).toISOString() }),
    };
    const wrongPurpose = event({ purpose: 'analytics' }); // product_viewed est de la personnalisation
    const res = await agent.post('/api/events').send({ events: [...Object.values(cases), wrongPurpose] }).expect(202);
    expect(res.body.accepted).toBe(0);
    for (const [reason, e] of Object.entries(cases)) {
      expect(res.body.rejected).toContainEqual({ id: e.id, reason });
      expect(await stored(e.id)).toMatchObject({ status: 'rejected', reject_reason: reason, villager_id: null });
    }
    expect(res.body.rejected).toContainEqual({ id: wrongPurpose.id, reason: 'invalid_schema' });
  });

  it('rejette tout événement sans le consentement de sa finalité', async () => {
    const agent = await signedIn('V-0042', { personalization: false, analytics: true });
    const viewed = event();
    const page = event({ type: 'page_viewed', purpose: 'analytics', payload: { page: 'home' } });
    const res = await agent.post('/api/events').send({ events: [viewed, page] }).expect(202);
    expect(res.body).toEqual({ accepted: 1, rejected: [{ id: viewed.id, reason: 'consent_missing' }] });
  });

  it("refuse les événements d'un visiteur non connecté (consentement visiteur : #21)", async () => {
    const res = await request(app).post('/api/events').send({ events: [event({ villagerId: null })] }).expect(202);
    expect(res.body.rejected[0].reason).toBe('consent_missing');
  });

  it("refuse d'envoyer des événements au nom d'un autre villageois", async () => {
    const agent = await signedIn('V-0001');
    const res = await agent.post('/api/events').send({ events: [event({ villagerId: 'V-0042' })] }).expect(202);
    expect(res.body.rejected[0].reason).toBe('invalid_schema');
  });

  it('refuse order_paid venant du navigateur (créé seulement par le serveur au webhook)', async () => {
    const agent = await signedIn();
    const paid = event({
      type: 'order_paid',
      payload: { orderId: 'O-S-1', items: [{ productId: 'FS-0001', quantity: 1, unitPriceBells: 173 }], totalBells: 173 },
    });
    const res = await agent.post('/api/events').send({ events: [paid] }).expect(202);
    expect(res.body.rejected[0].reason).toBe('invalid_schema');
  });

  it('refuse un lot vide ou trop gros', async () => {
    const empty = await request(app).post('/api/events').send({ events: [] });
    expect(empty.status).toBe(400);
    const tooBig = await request(app).post('/api/events').send({ events: Array.from({ length: 101 }, () => event()) });
    expect(tooBig.status).toBe(400);
    expect(tooBig.body.error.code).toBe('invalid_parameter');
  });
});

describe('consentements', () => {
  it('sont refusés par défaut, puis enregistrés séparément avec un historique', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/villager').send({ villagerId: 'V-0042' }).expect(200);
    const before = await agent.get('/api/me').expect(200);
    expect(before.body.villager.consents).toEqual({ personalization: false, analytics: false });

    await agent.put('/api/me/consents').send({ personalization: true, analytics: false }).expect(200);
    const res = await agent.put('/api/me/consents').send({ personalization: false, analytics: false }).expect(200);
    expect(res.body).toEqual({ personalization: false, analytics: false });

    const { rows } = await query("SELECT purpose, granted FROM consent WHERE villager_id = 'V-0042' ORDER BY id");
    expect(rows).toEqual([
      { purpose: 'personalization', granted: true },
      { purpose: 'personalization', granted: false },
    ]);
  });

  it('refuse une valeur qui n’est pas un booléen', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/villager').send({ villagerId: 'V-0042' }).expect(200);
    const res = await agent.put('/api/me/consents').send({ personalization: 'oui', analytics: false });
    expect(res.status).toBe(400);
  });
});
