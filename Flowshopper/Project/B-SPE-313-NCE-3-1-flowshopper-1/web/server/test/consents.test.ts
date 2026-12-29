// Consentements séparés (issue #21) : visiteur, retrait avec effet immédiat, profil envoyé ou oublié par la reco.
import { randomUUID } from 'node:crypto';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.ts';
import { config } from '../src/config.ts';
import { pool, query } from '../src/db.ts';

const app = createApp();
const VILLAGER = 'V-0994';
const SESSION = randomUUID();

// Fausse reco : garde les écritures reçues (PUT du profil, DELETE du profil)
let calls: { method: string; url: string }[] = [];
let reco: Server;

beforeAll(async () => {
  reco = createServer((req, res) => {
    calls.push({ method: req.method!, url: req.url! });
    req.resume();
    res.writeHead(204).end();
  });
  await new Promise<void>((resolve) => reco.listen(0, resolve));
  config.recoApiUrl = `http://localhost:${(reco.address() as AddressInfo).port}`;
  config.recoTimeoutMs = 500;
});

afterAll(async () => {
  await query('DELETE FROM event WHERE villager_id = $1 OR session_id = $2', [VILLAGER, SESSION]);
  await query('DELETE FROM consent WHERE villager_id = $1', [VILLAGER]);
  reco.close();
  await pool.end();
});

beforeEach(async () => {
  calls = [];
  await query('DELETE FROM consent WHERE villager_id = $1', [VILLAGER]);
  await query('DELETE FROM event WHERE villager_id = $1 OR session_id = $2', [VILLAGER, SESSION]);
});

const event = (purpose: 'personalization' | 'analytics', villagerId: string | null) => ({
  id: randomUUID(),
  type: purpose === 'analytics' ? 'page_viewed' : 'product_viewed',
  purpose,
  occurredAt: new Date().toISOString(),
  villagerId,
  sessionId: SESSION,
  simulated: false,
  payload: purpose === 'analytics' ? { page: 'home' } : { productId: 'FS-0001', source: 'catalog' },
});

const until = async (check: () => boolean) => {
  for (let i = 0; i < 50 && !check(); i++) await new Promise((r) => setTimeout(r, 20));
};

describe('visiteur non connecté', () => {
  it('sans choix ou après un refus : aucun événement gardé', async () => {
    for (const cookie of [undefined, 'fs_consent=analytics=0']) {
      const req = request(app).post('/api/events');
      if (cookie) req.set('Cookie', cookie);
      const res = await req.send({ events: [event('analytics', null)] }).expect(202);
      expect(res.body.rejected[0].reason).toBe('consent_missing');
    }
  });

  it('statistiques acceptées : les événements analytics sont gardés, jamais ceux de personnalisation', async () => {
    const res = await request(app).post('/api/events').set('Cookie', 'fs_consent=analytics=1')
      .send({ events: [event('analytics', null), event('personalization', null)] }).expect(202);
    expect(res.body.accepted).toBe(1);
    expect(res.body.rejected).toEqual([expect.objectContaining({ reason: 'consent_missing' })]);
  });
});

describe('villageois : retrait et accord', () => {
  async function signedIn(consents: { personalization: boolean; analytics: boolean }) {
    const agent = request.agent(app);
    await agent.post('/api/auth/villager').send({ villagerId: VILLAGER }).expect(200);
    await agent.put('/api/me/consents').send(consents).expect(200);
    return agent;
  }

  it('accorder la personnalisation envoie le profil déclaré à la reco', async () => {
    await signedIn({ personalization: true, analytics: false });
    await until(() => calls.length > 0);
    expect(calls).toContainEqual({ method: 'PUT', url: `/villagers/${VILLAGER}` });
  });

  it('retirer la personnalisation : effet immédiat, rien de ce qui attendait ne part, la reco oublie le profil', async () => {
    const agent = await signedIn({ personalization: true, analytics: true });
    const pending = event('personalization', VILLAGER);
    await agent.post('/api/events').send({ events: [pending, event('analytics', VILLAGER)] }).expect(202);
    calls = [];

    await agent.put('/api/me/consents').send({ personalization: false, analytics: true }).expect(200);
    const { rows: [row] } = await query('SELECT status, reject_reason, next_attempt_at FROM event WHERE id = $1', [pending.id]);
    expect(row).toEqual({ status: 'rejected', reject_reason: 'consent_withdrawn', next_attempt_at: null });
    await until(() => calls.length > 0);
    expect(calls).toContainEqual({ method: 'DELETE', url: `/villagers/${VILLAGER}/profile` });

    // L'événement suivant est refusé ; les statistiques, elles, continuent : les deux choix sont indépendants
    const after = await agent.post('/api/events').send({ events: [event('personalization', VILLAGER), event('analytics', VILLAGER)] }).expect(202);
    expect(after.body.accepted).toBe(1);
    expect(after.body.rejected).toEqual([expect.objectContaining({ reason: 'consent_missing' })]);
  });

  it('retirer les statistiques n’enlève pas la personnalisation', async () => {
    const agent = await signedIn({ personalization: true, analytics: true });
    await agent.put('/api/me/consents').send({ personalization: true, analytics: false }).expect(200);
    const res = await agent.post('/api/events').send({ events: [event('personalization', VILLAGER), event('analytics', VILLAGER)] }).expect(202);
    expect(res.body.accepted).toBe(1);
    expect(res.body.rejected).toEqual([expect.objectContaining({ reason: 'consent_missing' })]);
    expect(calls.some((c) => c.method === 'DELETE')).toBe(false);
  });
});
