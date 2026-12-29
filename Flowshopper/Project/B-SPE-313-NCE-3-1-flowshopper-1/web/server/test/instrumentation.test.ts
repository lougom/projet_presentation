// Santé de l'instrumentation et sessions simulées (issue #30). Base migrée et seedée requise.
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.ts';
import { config } from '../src/config.ts';
import { pool } from '../src/db.ts';
import { EVENT_TYPES } from '../src/events/schema.ts';

const app = createApp();
const SIM = 'V-S9930'; // compte de simulateur propre à ce test
const inserted: string[] = [];

beforeAll(async () => {
  await pool.query(
    `INSERT INTO villager (id, display_name, source, onboarding_done) VALUES ($1, 'Test #30', 'history', true) ON CONFLICT (id) DO NOTHING`,
    [SIM],
  );
  await pool.query(
    `INSERT INTO consent (villager_id, purpose, granted, policy_version)
     VALUES ($1, 'personalization', true, 'test'), ($1, 'analytics', true, 'test')`,
    [SIM],
  );
});

afterAll(async () => {
  await pool.query('DELETE FROM event WHERE id = ANY($1) OR villager_id = $2', [inserted, SIM]);
  await pool.query('DELETE FROM villager WHERE id = $1', [SIM]);
  await pool.end();
});

async function staff(staffId: 'nook' | 'isabelle' = 'isabelle') {
  const agent = request.agent(app);
  await agent.post('/api/auth/staff').send({ staffId, password: config.staffPassword }).expect(200);
  return agent;
}

async function storedEvent(type: string, status: 'accepted' | 'rejected' | 'failed', extra: { simulated?: boolean; lastError?: string } = {}) {
  const id = randomUUID();
  inserted.push(id);
  await pool.query(
    `INSERT INTO event (id, type, purpose, villager_id, session_id, occurred_at, payload, simulated, status, reject_reason, attempts, last_error)
     VALUES ($1, $2, 'personalization', NULL, $3, now(), '{"productId":"FS-0001","source":"catalog"}', $4, $5, $6, $7, $8)`,
    [id, type, randomUUID(), extra.simulated ?? false, status, status === 'rejected' ? 'unknown_product' : null,
      status === 'failed' ? 5 : 0, extra.lastError ?? null],
  );
  return id;
}

describe('sessions simulées', () => {
  it('un compte du simulateur est toujours marqué simulé, même si le navigateur dit le contraire', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/villager').send({ villagerId: SIM }).expect(200);
    const id = randomUUID();
    await agent.post('/api/events').send({ events: [{
      id, type: 'product_viewed', purpose: 'personalization', occurredAt: new Date().toISOString(),
      villagerId: SIM, sessionId: randomUUID(), simulated: false, payload: { productId: 'FS-0001', source: 'catalog' },
    }] }).expect(202);
    const { rows: [row] } = await pool.query('SELECT simulated, status FROM event WHERE id = $1', [id]);
    expect(row).toEqual({ simulated: true, status: 'accepted' });
  });
});

describe('GET /api/admin/instrumentation', () => {
  it("réservé à l'équipe de Nook, paramètres vérifiés", async () => {
    expect((await request(app).get('/api/admin/instrumentation')).status).toBe(401);
    const agent = await staff();
    expect((await agent.get('/api/admin/instrumentation?period=1an')).status).toBe(400);
    expect((await agent.get('/api/admin/instrumentation?simulated=oui')).status).toBe(400);
  });

  it('tous les types du contrat, reçus ou non, avec les gardés, les refusés et l’acheminement', async () => {
    const agent = await staff();
    const before = (await agent.get('/api/admin/instrumentation?period=24h').expect(200)).body;
    await storedEvent('product_viewed', 'accepted');
    await storedEvent('product_viewed', 'rejected');
    await storedEvent('product_viewed', 'accepted', { simulated: true });
    const after = (await agent.get('/api/admin/instrumentation?period=24h').expect(200)).body;

    expect(after.eventTypes.map((t: { type: string }) => t.type)).toEqual(EVENT_TYPES);
    const viewed = (body: { eventTypes: { type: string; kept: number; rejected: number }[] }) =>
      body.eventTypes.find((t) => t.type === 'product_viewed')!;
    expect(viewed(after).kept - viewed(before).kept).toBe(1); // le simulé est exclu par défaut
    expect(viewed(after).rejected - viewed(before).rejected).toBe(1);
    expect(after.pipeline.rejected - before.pipeline.rejected).toBe(1);
    expect(after.pipeline.rejectReasons).toEqual(expect.arrayContaining([expect.objectContaining({ reason: 'unknown_product' })]));

    const withSim = (await agent.get('/api/admin/instrumentation?period=24h&simulated=include').expect(200)).body;
    expect(viewed(withSim).kept).toBeGreaterThanOrEqual(viewed(after).kept + 1);
  });
});

describe('événements en échec', () => {
  it('listés avec leur dernière erreur, puis renvoyés par le gérant avec 5 nouveaux essais', async () => {
    const id = await storedEvent('product_viewed', 'failed', { lastError: 'HTTP 503' });
    const analyst = await staff('isabelle');
    const { body } = await analyst.get('/api/admin/instrumentation').expect(200);
    expect(body.failed.events).toEqual(expect.arrayContaining([
      expect.objectContaining({ id, type: 'product_viewed', attempts: 5, lastError: 'HTTP 503' }),
    ]));
    expect(body.failed.total).toBeGreaterThanOrEqual(1);

    expect((await analyst.post('/api/admin/instrumentation/retry').send({ ids: [id] })).status).toBe(403);
    const manager = await staff('nook');
    expect((await manager.post('/api/admin/instrumentation/retry').send({ ids: 'tout' })).status).toBe(400);
    expect((await manager.post('/api/admin/instrumentation/retry').send({ ids: [id] }).expect(200)).body).toEqual({ requeued: 1, ids: [id] });

    const { rows: [row] } = await pool.query(
      'SELECT status, attempts, last_error, next_attempt_at <= now() AS due FROM event WHERE id = $1', [id],
    );
    expect(row).toEqual({ status: 'accepted', attempts: 0, last_error: null, due: true });
  });
});
