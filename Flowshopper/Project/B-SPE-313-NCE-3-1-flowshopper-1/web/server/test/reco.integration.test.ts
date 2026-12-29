// Test d'intégration site ↔ vraie API de Louis (issue #10, CONTRACT.md section 5).
// Ignoré par défaut (la CI n'a pas l'API de Louis). Pour le lancer, l'API doit tourner :
//   docker compose up -d db reco
//   cd web && npm run test:reco
// RECO_API_URL vaut http://localhost:8000 par défaut.
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.ts';
import { config } from '../src/config.ts';
import { pool } from '../src/db.ts';

const enabled = process.env.RECO_INTEGRATION === '1';
const app = createApp();
const VILLAGER = 'V-0042'; // villageois de l'historique, connu de la reco (data/flowshopper_users.csv)

type RawItem = { product_id: string; score: number; reason: string };

async function raw(path: string) {
  const started = performance.now();
  const res = await fetch(new URL(path, config.recoApiUrl), { signal: AbortSignal.timeout(5000) });
  const ms = performance.now() - started;
  return { status: res.status, body: await res.json().catch(() => null), ms };
}

const percentile = (values: number[], p: number) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)];
};

describe.skipIf(!enabled)(`site ↔ vraie API reco (${config.recoApiUrl})`, () => {
  let consentsBefore: { purpose: string; granted: boolean }[] = [];

  beforeAll(async () => {
    const health = await fetch(new URL('/reco/popular?k=1', config.recoApiUrl)).catch(() => null);
    if (!health) throw new Error(`API reco injoignable sur ${config.recoApiUrl} : lancer « docker compose up -d reco »`);
    const { rows } = await pool.query(
      'SELECT DISTINCT ON (purpose) purpose, granted FROM consent WHERE villager_id = $1 ORDER BY purpose, created_at DESC, id DESC', [VILLAGER],
    );
    consentsBefore = rows;
  });

  afterAll(async () => {
    // Remet les consentements de V-0042 comme avant le test
    const agent = request.agent(app);
    await agent.post('/api/auth/villager').send({ villagerId: VILLAGER });
    const was = (purpose: string) => consentsBefore.find((c) => c.purpose === purpose)?.granted ?? false;
    await agent.put('/api/me/consents').send({ personalization: was('personalization'), analytics: was('analytics') });
    await pool.end();
  });

  describe("l'API respecte le contrat", () => {
    it.each([
      ['/reco/popular?k=5'],
      [`/reco/usual?villager_id=${VILLAGER}&k=5`],
      [`/reco/buy-again?villager_id=${VILLAGER}&k=5`],
      [`/reco/similar?product_id=FS-0001&k=5`],
      [`/reco/for-you?villager_id=${VILLAGER}&k=5`],
    ])('%s : 200, une liste [{ product_id, score, reason }], k au plus', async (path) => {
      const { status, body } = await raw(path);
      expect(status).toBe(200);
      expect(Array.isArray(body)).toBe(true);
      expect(body.length).toBeLessThanOrEqual(5);
      for (const item of body as RawItem[]) {
        expect(item.product_id).toMatch(/^FS-\d{4}$/);
        expect(typeof item.score).toBe('number');
        expect(item.reason.trim()).not.toBe('');
      }
    });

    it('erreurs explicites, jamais génériques', async () => {
      const unknown = await raw('/reco/similar?product_id=FS-9999&k=5');
      expect(unknown.status).toBe(404);
      expect(unknown.body?.detail).toBeTruthy();
      const invalid = await raw('/reco/popular?k=0');
      expect(invalid.status).toBe(422);
      expect(invalid.body?.detail).toBeTruthy();
    });

    it('villageois sans historique (compte du simulateur) : 200, jamais une erreur', async () => {
      const { status, body } = await raw('/reco/usual?villager_id=V-S0001&k=5');
      expect(status).toBe(200);
      expect(Array.isArray(body)).toBe(true);
    });
  });

  describe('le site affiche les vraies suggestions', () => {
    it('« Populaire sur l’île » pour un visiteur : des produits de la boutique, avec leur raison', async () => {
      const { body } = await request(app).get('/api/recommendations?feature=trending&k=5').expect(200);
      expect(body.feature).toBe('trending');
      expect(body.items.length).toBeGreaterThan(0);
      for (const item of body.items) {
        expect(item.product.id).toMatch(/^FS-\d{4}$/);
        expect(item.product.name).toBeTruthy();
        expect(item.reason).toBeTruthy();
      }
    });

    it('« Vos produits habituels » pour un villageois qui a accepté la personnalisation', async () => {
      const agent = request.agent(app);
      await agent.post('/api/auth/villager').send({ villagerId: VILLAGER }).expect(200);
      await agent.put('/api/me/consents').send({ personalization: true, analytics: false }).expect(200);
      const { body } = await agent.get('/api/recommendations?feature=usual&k=5').expect(200);
      expect(body.list).toBe('usual');
      expect(body.items.length).toBeGreaterThan(0);
      // Le site revérifie chaque suggestion : jamais un produit en rupture
      for (const item of body.items) expect(item.product.stock).toBeGreaterThan(0);
    });

    it('produit inconnu de la reco : la liste est cachée (503 reco_unavailable), la page continue', async () => {
      const { body } = await request(app).get('/api/recommendations?feature=similar&productId=FS-9999').expect(503);
      expect(body.error.code).toBe('reco_unavailable');
    });
  });

  it('temps de réponse vu par le site : moins de 300 ms (p95, 30 appels)', async () => {
    const times: number[] = [];
    for (let i = 0; i < 30; i++) {
      const started = performance.now();
      await request(app).get('/api/recommendations?feature=trending&k=5').expect(200);
      times.push(performance.now() - started);
    }
    const p50 = percentile(times, 50);
    const p95 = percentile(times, 95);
    console.log(`site → reco, populaire : p50 ${p50.toFixed(0)} ms, p95 ${p95.toFixed(0)} ms`);
    expect(p95).toBeLessThan(300);
  });
});
