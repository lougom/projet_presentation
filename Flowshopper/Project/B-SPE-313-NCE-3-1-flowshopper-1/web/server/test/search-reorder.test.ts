// Recherche réordonnée pour le villageois (issue #25), contre une fausse reco locale. Base migrée et seedée requise.
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.ts';
import { config } from '../src/config.ts';
import { pool } from '../src/db.ts';

const app = createApp();
const VILLAGER = 'V-0998';

let behaviour: 'reverse' | 'partial' | 'down' = 'reverse';
let lastBody: { villager_id?: string; query?: string; product_ids?: string[] } | undefined;
let reco: Server;

beforeAll(async () => {
  reco = createServer(async (req, res) => {
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(chunk as Buffer);
    // Seule la recherche réordonnée compte ici ; le profil envoyé quand on accepte la personnalisation (#21) est ignoré
    if (req.url !== '/reco/search-reorder') {
      res.writeHead(204).end();
      return;
    }
    lastBody = JSON.parse(Buffer.concat(chunks).toString());
    if (behaviour === 'down') {
      res.writeHead(503).end();
      return;
    }
    const ids = [...lastBody!.product_ids!].reverse();
    const chosen = behaviour === 'partial' ? ['FS-9999', ids[0], ids[0]] : ids;
    const items = chosen.map((productId) => ({ productId, score: 1, reason: 'Vous l\'avez acheté' }));
    res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ requestId: 'req-search', feature: 'search_reorder', items }));
  });
  await new Promise<void>((resolve) => reco.listen(0, resolve));
  config.recoApiUrl = `http://localhost:${(reco.address() as AddressInfo).port}`;
  config.recoTimeoutMs = 200;
});

afterAll(async () => {
  reco.close();
  await pool.end();
});

beforeEach(() => {
  behaviour = 'reverse';
  lastBody = undefined;
});

async function signedIn(personalization: boolean) {
  const agent = request.agent(app);
  await agent.post('/api/auth/villager').send({ villagerId: VILLAGER }).expect(200);
  await agent.put('/api/me/consents').send({ personalization, analytics: false }).expect(200);
  return agent;
}

const ids = (body: { items: { id: string }[] }) => body.items.map((p) => p.id);

describe('GET /api/products?q= pour un villageois', () => {
  it("remonte d'abord ce que la reco propose, sur toutes les pages", async () => {
    const standard = await request(app).get('/api/products?q=lait&pageSize=100').expect(200);
    const agent = await signedIn(true);

    const first = await agent.get('/api/products?q=lait&pageSize=5').expect(200);
    expect(first.body).toMatchObject({ personalOrder: 'on', requestId: 'req-search', total: standard.body.total });
    expect(lastBody).toEqual({ villager_id: VILLAGER, query: 'lait', product_ids: ids(standard.body) });
    const reversed = ids(standard.body).reverse();
    expect(ids(first.body)).toEqual(reversed.slice(0, 5));

    const second = await agent.get('/api/products?q=lait&pageSize=5&page=2').expect(200);
    expect(ids(second.body)).toEqual(reversed.slice(5, 10));
  });

  it("garde tous les résultats même si la reco en oublie, en ignorant l'inconnu et les doublons", async () => {
    behaviour = 'partial';
    const standard = await request(app).get('/api/products?q=lait&pageSize=100').expect(200);
    const agent = await signedIn(true);
    const res = await agent.get('/api/products?q=lait&pageSize=100').expect(200);
    const last = ids(standard.body).at(-1)!;
    expect(ids(res.body)).toEqual([last, ...ids(standard.body).filter((id) => id !== last)]);
  });

  it("« order=standard » : l'ordre de tout le monde, sans appeler la reco", async () => {
    const standard = await request(app).get('/api/products?q=lait&pageSize=5').expect(200);
    const agent = await signedIn(true);
    const res = await agent.get('/api/products?q=lait&pageSize=5&order=standard').expect(200);
    expect(ids(res.body)).toEqual(ids(standard.body));
    expect(res.body.personalOrder).toBe('off');
    expect(lastBody).toBeUndefined();
  });

  it("la reco ne répond pas : l'ordre standard, sans rien signaler", async () => {
    behaviour = 'down';
    const standard = await request(app).get('/api/products?q=lait&pageSize=5').expect(200);
    const agent = await signedIn(true);
    const res = await agent.get('/api/products?q=lait&pageSize=5').expect(200);
    expect(ids(res.body)).toEqual(ids(standard.body));
    expect(res.body.personalOrder).toBeUndefined();
  });

  it('sans consentement, avec un tri choisi ou sans mot cherché : la reco n\'est pas appelée', async () => {
    const refused = await signedIn(false);
    expect((await refused.get('/api/products?q=lait').expect(200)).body.personalOrder).toBeUndefined();
    const agent = await signedIn(true);
    expect((await agent.get('/api/products?q=lait&sort=price').expect(200)).body.personalOrder).toBeUndefined();
    expect((await agent.get('/api/products?subcategory=Bakery').expect(200)).body.personalOrder).toBeUndefined();
    expect(lastBody).toBeUndefined();
  });

  it('refuse un ordre inconnu', async () => {
    const res = await request(app).get('/api/products?q=lait&order=hasard');
    expect(res.status).toBe(400);
    expect(res.body.error.details).toEqual({ parameter: 'order' });
  });
});
