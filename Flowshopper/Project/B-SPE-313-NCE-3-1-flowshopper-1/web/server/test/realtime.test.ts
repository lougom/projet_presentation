// Temps réel (issue #8, CONTRACT.md section 7). Base migrée et seedée requise.
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { WebSocket } from 'ws';
import { createApp } from '../src/app.ts';
import { config } from '../src/config.ts';
import { pool, query } from '../src/db.ts';
import { attachRealtime } from '../src/realtime/hub.ts';

const app = createApp();
let server: Server;
let stop: () => void;
let base: string;
const PRODUCT = 'FS-0001';
let initialStock: number;

beforeAll(async () => {
  server = app.listen(0);
  stop = attachRealtime(server);
  base = `ws://127.0.0.1:${(server.address() as AddressInfo).port}/ws`;
  initialStock = (await query<{ stock: number }>('SELECT stock FROM product WHERE id = $1', [PRODUCT])).rows[0].stock;
});

afterAll(async () => {
  await query('UPDATE product SET stock = $2 WHERE id = $1', [PRODUCT, initialStock]);
  stop();
  await new Promise((resolve) => server.close(resolve));
  await pool.end();
});

type Msg = { type: string; channel: string; seq: number; sentAt: string; data: Record<string, unknown> };

// Petit client de test : garde les messages reçus et attend celui qui correspond
function connect(headers: Record<string, string> = {}) {
  const ws = new WebSocket(base, { headers });
  const received: Msg[] = [];
  const waiters: { match: (m: Msg) => boolean; resolve: (m: Msg) => void }[] = [];
  ws.on('message', (raw) => {
    const msg = JSON.parse(raw.toString()) as Msg;
    // Un message ne sert qu'à une seule attente ; sinon il est gardé pour la suivante
    const w = waiters.find((x) => x.match(msg));
    if (w) { waiters.splice(waiters.indexOf(w), 1); w.resolve(msg); } else received.push(msg);
  });
  const next = (match: (m: Msg) => boolean, timeout = 2000) =>
    new Promise<Msg>((resolve, reject) => {
      const found = received.find(match);
      if (found) { received.splice(received.indexOf(found), 1); return resolve(found); }
      const timer = setTimeout(() => reject(new Error('message attendu non reçu')), timeout);
      waiters.push({ match, resolve: (m) => { clearTimeout(timer); resolve(m); } });
    });
  const opened = new Promise<void>((resolve, reject) => { ws.on('open', () => resolve()); ws.on('error', reject); });
  const send = (msg: object) => ws.send(JSON.stringify(msg));
  return { ws, opened, next, send, received };
}

async function cookieOf(path: string, body: object) {
  const res = await request(app).post(path).send(body);
  return (res.headers['set-cookie'] as unknown as string[])[0].split(';')[0];
}

describe('connexion et abonnement', () => {
  it('un visiteur peut écouter le stock', async () => {
    const c = connect();
    await c.opened;
    c.send({ type: 'subscribe', channels: ['stock'] });
    const msg = await c.next((m) => m.type === 'subscribed');
    expect(msg.data.channels).toEqual(['stock']);
    expect(typeof (msg.data.seq as Record<string, number>).stock).toBe('number');
    c.ws.close();
  });

  it('refuse les canaux réservés à un visiteur', async () => {
    const c = connect();
    await c.opened;
    c.send({ type: 'subscribe', channels: ['orders', 'backoffice.sales', 'nimporte.quoi'] });
    const errors = await Promise.all([1, 2, 3].map(() => c.next((m) => m.type === 'error')));
    expect(errors.map((e) => e.data)).toEqual([
      { code: 'forbidden_channel', channel: 'orders' },
      { code: 'forbidden_channel', channel: 'backoffice.sales' },
      { code: 'forbidden_channel', channel: 'nimporte.quoi' },
    ]);
    expect((await c.next((m) => m.type === 'subscribed')).data.channels).toEqual([]);
    c.ws.close();
  });

  it("l'analyste a backoffice.stock mais pas backoffice.events (gérant seulement)", async () => {
    const cookie = await cookieOf('/api/auth/staff', { staffId: 'isabelle', password: config.staffPassword });
    const c = connect({ cookie });
    await c.opened;
    c.send({ type: 'subscribe', channels: ['backoffice.stock', 'backoffice.events'] });
    expect((await c.next((m) => m.type === 'error')).data).toEqual({ code: 'forbidden_channel', channel: 'backoffice.events' });
    expect((await c.next((m) => m.type === 'subscribed')).data.channels).toEqual(['backoffice.stock']);
    c.ws.close();
  });

  it('un villageois connecté peut écouter ses commandes et ses suggestions', async () => {
    const cookie = await cookieOf('/api/auth/villager', { villagerId: 'V-0042' });
    const c = connect({ cookie });
    await c.opened;
    c.send({ type: 'subscribe', channels: ['orders', 'suggestions'] });
    expect((await c.next((m) => m.type === 'subscribed')).data.channels).toEqual(['orders', 'suggestions']);
    c.ws.close();
  });

  it('répond invalid_message à un message mal formé', async () => {
    const c = connect();
    await c.opened;
    c.ws.send('pas du json');
    expect((await c.next((m) => m.type === 'error')).data.code).toBe('invalid_message');
    c.ws.close();
  });

  it("refuse une page d'un autre site (Origin différente)", async () => {
    const c = connect({ origin: 'https://site-pirate.example' });
    await expect(c.opened).rejects.toThrow(/403/);
  });

  it('refuse une autre adresse que /ws', async () => {
    const ws = new WebSocket(base.replace('/ws', '/autre'));
    await expect(new Promise((resolve, reject) => { ws.on('open', resolve); ws.on('error', reject); })).rejects.toThrow(/404/);
  });
});

describe('stock en direct', () => {
  it('le gérant change un stock : tous les abonnés reçoivent stock.updated avec seq qui se suit', async () => {
    const tabs = [connect(), connect()];
    await Promise.all(tabs.map((t) => t.opened));
    tabs.forEach((t) => t.send({ type: 'subscribe', channels: ['stock'] }));
    const subscribed = await Promise.all(tabs.map((t) => t.next((m) => m.type === 'subscribed')));
    const startSeq = (subscribed[0].data.seq as Record<string, number>).stock;

    const manager = await cookieOf('/api/auth/staff', { staffId: 'nook', password: config.staffPassword });
    const res = await request(app).put(`/api/admin/products/${PRODUCT}/stock`).set('Cookie', manager).send({ stock: 7 });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ productId: PRODUCT, stock: 7, available: true });

    for (const t of tabs) {
      const msg = await t.next((m) => m.type === 'stock.updated');
      expect(msg).toMatchObject({ channel: 'stock', seq: startSeq + 1, data: { productId: PRODUCT, stock: 7, available: true } });
      expect(Date.parse(msg.sentAt)).not.toBeNaN();
    }
    tabs.forEach((t) => t.ws.close());
  });

  it('une rupture prévient aussi le back-office (stock.alert)', async () => {
    const manager = await cookieOf('/api/auth/staff', { staffId: 'nook', password: config.staffPassword });
    const c = connect({ cookie: manager });
    await c.opened;
    c.send({ type: 'subscribe', channels: ['backoffice.stock'] });
    await c.next((m) => m.type === 'subscribed');
    await request(app).put(`/api/admin/products/${PRODUCT}/stock`).set('Cookie', manager).send({ stock: 0 });
    expect((await c.next((m) => m.type === 'stock.alert')).data).toMatchObject({ productId: PRODUCT, stock: 0, level: 'out', reportedToReco: false });
    c.ws.close();
  });

  it('un produit qui passe sous 5 en stock prévient le back-office une seule fois (alerte « stock bas », #41)', async () => {
    const manager = await cookieOf('/api/auth/staff', { staffId: 'nook', password: config.staffPassword });
    await request(app).put(`/api/admin/products/${PRODUCT}/stock`).set('Cookie', manager).send({ stock: 20 }).expect(200);
    const c = connect({ cookie: manager });
    await c.opened;
    c.send({ type: 'subscribe', channels: ['backoffice.stock'] });
    await c.next((m) => m.type === 'subscribed');
    await request(app).put(`/api/admin/products/${PRODUCT}/stock`).set('Cookie', manager).send({ stock: 3 });
    const alert = (await c.next((m) => m.type === 'stock.alert')).data;
    expect(alert).toEqual({ productId: PRODUCT, name: expect.any(String), stock: 3, level: 'low' });
    expect(alert.name).not.toBe(PRODUCT);
    // Déjà bas : pas de nouvelle alerte à 2, seulement la mise à jour du stock
    await request(app).put(`/api/admin/products/${PRODUCT}/stock`).set('Cookie', manager).send({ stock: 2 });
    await new Promise((r) => setTimeout(r, 200));
    expect(c.received.filter((m) => m.type === 'stock.alert')).toHaveLength(0); // la première a déjà été lue
    c.ws.close();
  });

  it("refuse la correction de stock à l'analyste, à un visiteur et une valeur invalide", async () => {
    const analyst = await cookieOf('/api/auth/staff', { staffId: 'isabelle', password: config.staffPassword });
    const manager = await cookieOf('/api/auth/staff', { staffId: 'nook', password: config.staffPassword });
    expect((await request(app).put(`/api/admin/products/${PRODUCT}/stock`).send({ stock: 3 })).status).toBe(401);
    expect((await request(app).put(`/api/admin/products/${PRODUCT}/stock`).set('Cookie', analyst).send({ stock: 3 })).status).toBe(403);
    expect((await request(app).put(`/api/admin/products/${PRODUCT}/stock`).set('Cookie', manager).send({ stock: -1 })).status).toBe(400);
    expect((await request(app).put(`/api/admin/products/${PRODUCT}/stock`).set('Cookie', manager).send({ stock: 1.5 })).status).toBe(400);
    expect((await request(app).put('/api/admin/products/FS-9999/stock').set('Cookie', manager).send({ stock: 3 })).status).toBe(404);
  });
});

describe('déconnexion', () => {
  it('se déconnecter ferme la connexion temps réel de la session', async () => {
    const cookie = await cookieOf('/api/auth/villager', { villagerId: 'V-0042' });
    const c = connect({ cookie });
    await c.opened;
    const closed = new Promise<number>((resolve) => c.ws.on('close', (code) => resolve(code)));
    await request(app).post('/api/auth/logout').set('Cookie', cookie);
    expect(await closed).toBe(4001);
  });
});

describe('flux de données (back-office)', () => {
  it('le gérant reçoit un résumé des événements, sans identifiant de villageois', async () => {
    const manager = await cookieOf('/api/auth/staff', { staffId: 'nook', password: config.staffPassword });
    const c = connect({ cookie: manager });
    await c.opened;
    c.send({ type: 'subscribe', channels: ['backoffice.events'] });
    await c.next((m) => m.type === 'subscribed');
    // Visiteur sans consentement : rejeté (consent_missing), mais compté dans le résumé
    await request(app).post('/api/events').send({ events: [{ id: crypto.randomUUID(), type: 'product_viewed' }] });
    const summary = await c.next((m) => m.type === 'events.summary', 3000);
    expect(summary.data.rejected).toBeGreaterThanOrEqual(1);
    expect(JSON.stringify(summary.data)).not.toMatch(/V-\d{4}/);
    c.ws.close();
  });
});
