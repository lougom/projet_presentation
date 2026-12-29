// Panier du villageois connecté (issue #13). Base migrée et seedée requise.
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.ts';
import { pool } from '../src/db.ts';

const app = createApp();
afterAll(() => pool.end());

// Un villageois réservé à ces tests, panier vidé avant chacun.
const VILLAGER = 'V-0999';

async function signedIn() {
  const agent = request.agent(app);
  await agent.post('/api/auth/villager').send({ villagerId: VILLAGER }).expect(200);
  return agent;
}

beforeEach(async () => {
  await pool.query('DELETE FROM cart_item WHERE villager_id = $1', [VILLAGER]);
});

describe('panier', () => {
  it('demande une connexion', async () => {
    const res = await request(app).get('/api/me/cart');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('not_signed_in');
  });

  it('commence vide', async () => {
    const agent = await signedIn();
    const res = await agent.get('/api/me/cart').expect(200);
    expect(res.body).toEqual({ items: [], itemCount: 0, totalBells: 0 });
  });

  it('ajoute, change la quantité et calcule le total', async () => {
    const agent = await signedIn();
    await agent.put('/api/me/cart/items/FS-0001').send({ quantity: 2 }).expect(200);
    const res = await agent.put('/api/me/cart/items/FS-0002').send({ quantity: 1, addedFrom: 'similar' }).expect(200);
    expect(res.body.itemCount).toBe(3);
    expect(res.body.totalBells).toBe(2 * 173 + 451);
    expect(res.body.items.map((l: { product: { id: string } }) => l.product.id)).toEqual(['FS-0001', 'FS-0002']);
    expect(res.body.items[1]).toMatchObject({ quantity: 1, addedFrom: 'similar', available: true });

    const updated = await agent.put('/api/me/cart/items/FS-0001').send({ quantity: 5 }).expect(200);
    expect(updated.body.items[0].quantity).toBe(5);
  });

  it('garde le panier entre deux connexions', async () => {
    const first = await signedIn();
    await first.put('/api/me/cart/items/FS-0001').send({ quantity: 1 }).expect(200);
    const second = await signedIn();
    const res = await second.get('/api/me/cart').expect(200);
    expect(res.body.itemCount).toBe(1);
  });

  it('retire un produit, puis vide le panier', async () => {
    const agent = await signedIn();
    await agent.put('/api/me/cart/items/FS-0001').send({ quantity: 1 });
    await agent.put('/api/me/cart/items/FS-0002').send({ quantity: 1 });
    const removed = await agent.delete('/api/me/cart/items/FS-0001').expect(200);
    expect(removed.body.items).toHaveLength(1);
    const cleared = await agent.delete('/api/me/cart').expect(200);
    expect(cleared.body.items).toEqual([]);
  });

  it("refuse un produit en rupture ou plus que le stock", async () => {
    const agent = await signedIn();
    const outOfStock = await agent.put('/api/me/cart/items/FS-0014').send({ quantity: 1 });
    expect(outOfStock.status).toBe(409);
    expect(outOfStock.body.error.code).toBe('out_of_stock');

    const tooMany = await agent.put('/api/me/cart/items/FS-0001').send({ quantity: 99 });
    expect(tooMany.status).toBe(409);
    expect(tooMany.body.error).toMatchObject({ code: 'insufficient_stock', details: { available: 59 } });
  });

  it("signale une ligne devenue indisponible et ne la compte plus dans le total", async () => {
    const agent = await signedIn();
    await agent.put('/api/me/cart/items/FS-0001').send({ quantity: 2 });
    await pool.query("UPDATE product SET stock = 1 WHERE id = 'FS-0001'");
    try {
      const res = await agent.get('/api/me/cart').expect(200);
      expect(res.body.items[0].available).toBe(false);
      expect(res.body.totalBells).toBe(0);
    } finally {
      await pool.query("UPDATE product SET stock = 59 WHERE id = 'FS-0001'");
    }
  });

  it.each([
    [{ quantity: 0 }, 'quantity'],
    [{ quantity: 1.5 }, 'quantity'],
    [{ quantity: 1, addedFrom: 'pub' }, 'addedFrom'],
  ])('refuse %j', async (body, parameter) => {
    const agent = await signedIn();
    const res = await agent.put('/api/me/cart/items/FS-0001').send(body);
    expect(res.status).toBe(400);
    expect(res.body.error).toMatchObject({ code: 'invalid_parameter', details: { parameter } });
  });

  it('renvoie 404 pour un produit inconnu', async () => {
    const agent = await signedIn();
    const res = await agent.put('/api/me/cart/items/FS-9999').send({ quantity: 1 });
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('product_not_found');
  });
});

// Issue #15 : « Refaire mon panier habituel » remet les produits d'une commande passée dans le panier
describe('refaire un panier', () => {
  const ORDER = 'O-T-reorder';
  const [KEPT, PARTIAL, GONE] = ['FS-0096', 'FS-0097', 'FS-0098'];
  let stocks: Record<string, number> = {};

  beforeEach(async () => {
    const { rows } = await pool.query<{ id: string; stock: number }>('SELECT id, stock FROM product WHERE id = ANY($1)', [[KEPT, PARTIAL, GONE]]);
    stocks = Object.fromEntries(rows.map((r) => [r.id, r.stock]));
    await pool.query('UPDATE product SET stock = 2 WHERE id = $1', [PARTIAL]);
    await pool.query('UPDATE product SET stock = 0 WHERE id = $1', [GONE]);
    await pool.query(
      `INSERT INTO customer_order (id, villager_id, source, status, total_bells) VALUES ($1, $2, 'site', 'paid', 1000)`,
      [ORDER, VILLAGER],
    );
    await pool.query(
      'INSERT INTO order_item (order_id, product_id, quantity, unit_price_bells) VALUES ($1, $2, 3, 100), ($1, $3, 5, 100), ($1, $4, 1, 100)',
      [ORDER, KEPT, PARTIAL, GONE],
    );
    return async () => {
      await pool.query('DELETE FROM order_item WHERE order_id = $1', [ORDER]);
      await pool.query('DELETE FROM customer_order WHERE id = $1', [ORDER]);
      for (const [id, stock] of Object.entries(stocks)) await pool.query('UPDATE product SET stock = $2 WHERE id = $1', [id, stock]);
    };
  });

  it('ajoute la dernière commande payée, limite au stock et signale les ruptures', async () => {
    const agent = await signedIn();
    const res = await agent.post('/api/me/cart/reorder').send({}).expect(200);
    expect(res.body.orderId).toBe(ORDER);
    expect(res.body.added).toEqual([{ productId: KEPT, quantity: 3 }, { productId: PARTIAL, quantity: 2 }]);
    expect(res.body.outOfStock.map((p: { id: string }) => p.id)).toEqual([GONE]);
    expect(res.body.cart.items.map((l: { product: { id: string }; quantity: number; addedFrom: string }) => [l.product.id, l.quantity, l.addedFrom]))
      .toEqual([[KEPT, 3, 'usual_cart'], [PARTIAL, 2, 'usual_cart']]);
  });

  it("ne baisse jamais une quantité déjà dans le panier", async () => {
    const agent = await signedIn();
    await agent.put(`/api/me/cart/items/${KEPT}`).send({ quantity: 5 }).expect(200);
    const res = await agent.post('/api/me/cart/reorder').send({ orderId: ORDER }).expect(200);
    expect(res.body.added).toEqual([{ productId: PARTIAL, quantity: 2 }]);
    expect(res.body.cart.items.find((l: { product: { id: string } }) => l.product.id === KEPT)).toMatchObject({ quantity: 5, addedFrom: 'manual' });
  });

  it("refuse la commande d'un autre villageois", async () => {
    const agent = await signedIn();
    const { rows: [other] } = await pool.query<{ id: string }>("SELECT id FROM customer_order WHERE villager_id <> $1 LIMIT 1", [VILLAGER]);
    const res = await agent.post('/api/me/cart/reorder').send({ orderId: other.id });
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('order_not_found');
  });

  it('demande une connexion', async () => {
    expect((await request(app).post('/api/me/cart/reorder').send({})).status).toBe(401);
  });
});
