// Activité en direct du back-office (issue #27) : le trafic simulé est exclu par défaut. Base migrée et seedée requise.
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.ts';
import { config } from '../src/config.ts';
import { pool } from '../src/db.ts';

const app = createApp();
const inserted: string[] = [];
afterAll(async () => {
  await pool.query('DELETE FROM event WHERE id = ANY($1)', [inserted]);
  await pool.end();
});

async function staff() {
  const agent = request.agent(app);
  await agent.post('/api/auth/staff').send({ staffId: 'isabelle', password: config.staffPassword }).expect(200);
  return agent;
}

async function insertEvents(simulated: boolean, count: number) {
  const session = randomUUID();
  for (let i = 0; i < count; i++) {
    const id = randomUUID();
    inserted.push(id);
    await pool.query(
      `INSERT INTO event (id, type, purpose, villager_id, session_id, occurred_at, payload, simulated, status)
       VALUES ($1, 'page_viewed', 'analytics', 'V-0042', $2, now(), '{"page":"home"}', $3, 'accepted')`,
      [id, session, simulated],
    );
  }
}

describe('GET /api/admin/activity', () => {
  it('compte le trafic réel, et le trafic simulé seulement si on le demande', async () => {
    const agent = await staff();
    const before = (await agent.get('/api/admin/activity').expect(200)).body;
    const beforeAll = (await agent.get('/api/admin/activity?simulated=include').expect(200)).body;

    await insertEvents(false, 2);
    await insertEvents(true, 3);

    const real = (await agent.get('/api/admin/activity').expect(200)).body;
    expect(real).toMatchObject({ windowMinutes: 15, includeSimulated: false });
    expect(real.events - before.events).toBe(2);
    expect(real.sessions - before.sessions).toBe(1);
    expect(real.simulated.events - before.simulated.events).toBe(3);
    expect(real.simulated.sessions - before.simulated.sessions).toBe(1);

    const all = (await agent.get('/api/admin/activity?simulated=include').expect(200)).body;
    expect(all.events - beforeAll.events).toBe(5);
    expect(all.byType.find((t: { type: string }) => t.type === 'page_viewed').count).toBeGreaterThanOrEqual(5);
  });

  it("réservé à l'équipe, avec un filtre connu", async () => {
    expect((await request(app).get('/api/admin/activity')).status).toBe(401);
    const agent = await staff();
    expect((await agent.get('/api/admin/activity?simulated=peut-etre')).status).toBe(400);
  });
});
