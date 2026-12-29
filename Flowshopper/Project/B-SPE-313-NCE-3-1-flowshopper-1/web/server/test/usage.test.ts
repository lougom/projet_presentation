// Recommandations et usage (issue #26). Base migrée et seedée requise.
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.ts';
import { config } from '../src/config.ts';
import { pool } from '../src/db.ts';

const app = createApp();
const VILLAGER = 'V-0950';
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

async function event(type: string, payload: object, { simulated = false, daysAgo = 0 } = {}) {
  const id = randomUUID();
  inserted.push(id);
  await pool.query(
    `INSERT INTO event (id, type, purpose, villager_id, session_id, occurred_at, payload, simulated, status, received_at)
     VALUES ($1, $2, 'analytics', $3, $4, now(), $5, $6, 'accepted', now() - make_interval(days => $7))`,
    [id, type, VILLAGER, randomUUID(), JSON.stringify(payload), simulated, daysAgo],
  );
}

type Row = Record<string, number> & { feature?: string; name?: string };
const row = (list: Row[], key: string) => list.find((r) => (r.feature ?? r.name) === key)!;

describe('GET /api/admin/usage', () => {
  it('pour chaque feature : affichées, cliquées, ajoutées, ignorées ; le trafic simulé à part', async () => {
    const agent = await staff();
    const before = (await agent.get('/api/admin/usage?period=24h').expect(200)).body;
    const r = { feature: 'cold_start', requestId: 'req-usage' };
    await event('recommendation_shown', { ...r, productIds: ['FS-0001', 'FS-0002', 'FS-0003'] });
    await event('recommendation_clicked', { ...r, productId: 'FS-0001', position: 1 });
    await event('recommendation_added', { ...r, productId: 'FS-0001' });
    await event('recommendation_dismissed_stat', r);
    await event('recommendation_shown', { ...r, productIds: ['FS-0004'] }, { simulated: true });
    // Hors période (24 h)
    await event('recommendation_added', { ...r, productId: 'FS-0002' }, { daysAgo: 3 });

    const after = (await agent.get('/api/admin/usage?period=24h').expect(200)).body;
    expect(after.recommendations.map((x: { feature: string }) => x.feature)).toEqual(['trending', 'dont_forget', 'similar', 'for_you', 'cold_start']);
    const [b, a] = [row(before.recommendations, 'cold_start'), row(after.recommendations, 'cold_start')];
    expect({ lists: a.lists - b.lists, shown: a.shown - b.shown, clicked: a.clicked - b.clicked, added: a.added - b.added, dismissed: a.dismissed - b.dismissed })
      .toEqual({ lists: 1, shown: 3, clicked: 1, added: 1, dismissed: 1 });

    const withSimulated = (await agent.get('/api/admin/usage?period=24h&simulated=include').expect(200)).body;
    expect(row(withSimulated.recommendations, 'cold_start').shown - a.shown).toBeGreaterThanOrEqual(1);
    const week = (await agent.get('/api/admin/usage?period=7j').expect(200)).body;
    expect(row(week.recommendations, 'cold_start').added).toBeGreaterThan(a.added - 1);
  });

  it('fonctions de la boutique : utilisées, découvertes, jamais utilisées', async () => {
    const agent = await staff();
    const before = row((await agent.get('/api/admin/usage?period=24h').expect(200)).body.features, 'compare');
    await event('feature_used', { name: 'compare' });
    await event('feature_used', { name: 'compare' });
    const body = (await agent.get('/api/admin/usage?period=24h').expect(200)).body;
    expect(body.features.map((f: { name: string }) => f.name)).toEqual(
      ['usual_cart_reorder', 'compare', 'filters', 'display_settings', 'suggestion_count', 'preferences_edit'],
    );
    const after = row(body.features, 'compare');
    // 2 usages, 1 villageois, qui la découvre (premier usage pendant la période)
    expect({ uses: after.uses - before.uses, villagers: after.villagers - before.villagers, discovered: after.discovered - before.discovered })
      .toEqual({ uses: 2, villagers: 1, discovered: 1 });
  });

  it("réservé à l'équipe, avec une période et un filtre connus", async () => {
    expect((await request(app).get('/api/admin/usage')).status).toBe(401);
    const agent = await staff();
    expect((await agent.get('/api/admin/usage?period=1an')).status).toBe(400);
    expect((await agent.get('/api/admin/usage?simulated=oui')).status).toBe(400);
  });
});
