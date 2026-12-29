// Vue « Ventes et stock » du back-office (issue #31). Base migrée et seedée requise.
import { randomUUID } from 'node:crypto';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.ts';
import { config } from '../src/config.ts';
import { pool, query } from '../src/db.ts';
import { invalidateSalesCache } from '../src/routes/sales.ts';

const app = createApp();
const SOLD = 'FS-0002';
const OUT = 'FS-0003';
const ORDER = `O-S-${randomUUID()}`;
let initialStock = 0;
let recoUp = false;
let reco: Server;
const reported: string[] = [];

beforeAll(async () => {
  initialStock = (await query<{ stock: number }>('SELECT stock FROM product WHERE id = $1', [OUT])).rows[0].stock;
  // Fausse reco : répond 204 aux signalements de rupture, ou coupée
  reco = createServer((req, res) => {
    if (!recoUp) return res.destroy();
    reported.push(req.url ?? '');
    res.writeHead(204).end();
  });
  await new Promise<void>((resolve) => reco.listen(0, resolve));
  config.recoApiUrl = `http://localhost:${(reco.address() as AddressInfo).port}`;
});

afterAll(async () => {
  await query('DELETE FROM customer_order WHERE id = $1', [ORDER]);
  await query('UPDATE product SET stock = $2 WHERE id = $1', [OUT, initialStock]);
  await query('DELETE FROM reco_availability_report WHERE product_id = $1', [OUT]);
  reco.close();
  await pool.end();
});

async function staff(staffId: 'nook' | 'isabelle') {
  const agent = request.agent(app);
  await agent.post('/api/auth/staff').send({ staffId, password: config.staffPassword }).expect(200);
  return agent;
}

const until = async (check: () => Promise<boolean>) => {
  for (let i = 0; i < 50 && !(await check()); i++) await new Promise((r) => setTimeout(r, 20));
};

describe('GET /api/admin/sales', () => {
  it("réservé à l'équipe de Nook, période vérifiée", async () => {
    expect((await request(app).get('/api/admin/sales')).status).toBe(401);
    expect((await (await staff('isabelle')).get('/api/admin/sales?period=10ans')).status).toBe(400);
  });

  it('une vente payée compte dans les totaux, la courbe et les meilleures ventes', async () => {
    const analyst = await staff('isabelle');
    const before = (await analyst.get('/api/admin/sales?period=7j').expect(200)).body;

    await query(
      `INSERT INTO customer_order (id, villager_id, order_number, source, status, total_bells, paid_at)
       VALUES ($1, 'V-0042', 999, 'site', 'paid', 50000, now())`,
      [ORDER],
    );
    await query('INSERT INTO order_item (order_id, product_id, quantity, unit_price_bells) VALUES ($1, $2, 500, 100)', [ORDER, SOLD]);
    // Commande écrite directement en base : on vide le cache comme le fait un vrai paiement (saleRecorded)
    invalidateSalesCache();

    const after = (await analyst.get('/api/admin/sales?period=7j').expect(200)).body;
    expect(after.totals.orders - before.totals.orders).toBe(1);
    expect(after.totals.units - before.totals.units).toBe(500);
    expect(after.totals.bells - before.totals.bells).toBe(50000);
    expect(after.totals.siteOrders - before.totals.siteOrders).toBe(1);
    expect(after.best[0]).toMatchObject({ id: SOLD, units: expect.any(Number) });
    expect(after.best[0].units).toBeGreaterThanOrEqual(500);

    // 7 jours : une valeur par jour, la dernière (aujourd'hui) contient la vente
    expect(after.bucket).toBe('day');
    expect(after.series.length).toBeGreaterThanOrEqual(7);
    const sum = (body: { series: { units: number }[] }) => body.series.reduce((n, s) => n + s.units, 0);
    expect(sum(after) - sum(before)).toBe(500);
  });

  it('pires ventes : seulement des produits disponibles, du moins vendu au plus vendu', async () => {
    const { body } = await (await staff('isabelle')).get('/api/admin/sales?period=12m').expect(200);
    expect(body.bucket).toBe('month');
    expect(body.worst).toHaveLength(10);
    for (const p of body.worst) expect(p.stock).toBeGreaterThan(0);
    const units = body.worst.map((p: { units: number }) => p.units);
    expect(units).toEqual([...units].sort((a, b) => a - b));
    expect(body.best[0].units).toBeGreaterThanOrEqual(units.at(-1));
  });
});

describe('stock et ruptures signalées à la reco', () => {
  it('niveaux de stock, alertes, et ce que la reco sait de chaque rupture', async () => {
    const manager = await staff('nook');
    recoUp = false;
    await manager.put(`/api/admin/products/${OUT}/stock`).send({ stock: 0 }).expect(200);
    const alert = async () => (await manager.get('/api/admin/sales').expect(200)).body.stock.alerts.find((a: { id: string }) => a.id === OUT);
    await until(async () => (await alert())?.reco === 'failed');

    const { body } = await manager.get('/api/admin/sales').expect(200);
    expect(body.lowStockThreshold).toBe(5);
    expect(body.stock.levels.out).toBeGreaterThanOrEqual(1);
    expect(body.stock.levels.out + body.stock.levels.low + body.stock.levels.ok).toBeGreaterThan(800);
    expect(await alert()).toMatchObject({ id: OUT, stock: 0, reco: 'failed' }); // reco coupée : pas reçu

    // La reco revient : le gérant renvoie les ruptures qu'elle n'a pas reçues
    recoUp = true;
    expect((await (await staff('isabelle')).post('/api/admin/sales/report-out-of-stock')).status).toBe(403);
    const sent = (await manager.post('/api/admin/sales/report-out-of-stock').expect(200)).body;
    expect(sent.delivered).toBeGreaterThanOrEqual(1);
    expect(reported).toContain(`/products/${OUT}/availability`);
    expect(await alert()).toMatchObject({ id: OUT, reco: 'delivered' });
  });
});

describe('performance (#38)', () => {
  it('les agrégats de ventes sont en cache, et une vente payée vide le cache', async () => {
    const analyst = await staff('isabelle');
    invalidateSalesCache();
    const t0 = performance.now();
    await analyst.get('/api/admin/sales?period=12m').expect(200);
    const cold = performance.now() - t0;
    const t1 = performance.now();
    const warm = (await analyst.get('/api/admin/sales?period=12m').expect(200)).body;
    expect(performance.now() - t1).toBeLessThan(cold);

    // Une vente payée (saleRecorded) vide le cache : la vue en direct la voit tout de suite
    const { saleRecorded } = await import('../src/realtime/notify.ts');
    const order = `O-S-${randomUUID()}`;
    await query(`INSERT INTO customer_order (id, villager_id, order_number, source, status, total_bells, paid_at) VALUES ($1, 'V-0042', 998, 'site', 'paid', 100, now())`, [order]);
    await query('INSERT INTO order_item (order_id, product_id, quantity, unit_price_bells) VALUES ($1, $2, 1, 100)', [order, SOLD]);
    saleRecorded(order, [{ productId: SOLD, quantity: 1 }], 100);
    const after = (await analyst.get('/api/admin/sales?period=12m').expect(200)).body;
    expect(after.totals.orders).toBe(warm.totals.orders + 1);
    await query('DELETE FROM customer_order WHERE id = $1', [order]);
    invalidateSalesCache();
  });
});
