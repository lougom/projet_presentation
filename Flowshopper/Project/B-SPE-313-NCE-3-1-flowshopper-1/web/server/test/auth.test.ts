// Connexion des villageois et de l'équipe de Nook (issue #6). Base migrée et seedée requise.
import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.ts';
import { config } from '../src/config.ts';
import { pool } from '../src/db.ts';

const app = createApp();
afterAll(() => pool.end());

describe('connexion villageois', () => {
  it("connecte V-0042 avec son identifiant et pose un cookie httpOnly", async () => {
    const res = await request(app).post('/api/auth/villager').send({ villagerId: 'V-0042' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ kind: 'villager', villagerId: 'V-0042' });
    const cookie = res.headers['set-cookie']?.[0] ?? '';
    expect(cookie).toMatch(/^fs_session=/);
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Lax/);
  });

  it('accepte les minuscules et les espaces', async () => {
    const res = await request(app).post('/api/auth/villager').send({ villagerId: '  v-0042 ' });
    expect(res.status).toBe(200);
    expect(res.body.villagerId).toBe('V-0042');
  });

  it('refuse un identifiant mal formé', async () => {
    const res = await request(app).post('/api/auth/villager').send({ villagerId: 'tortimer' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('invalid_villager_id');
  });

  it('refuse un villageois inconnu', async () => {
    const res = await request(app).post('/api/auth/villager').send({ villagerId: 'V-9999' });
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('villager_not_found');
  });

  it('retrouve son profil et son historique, puis se déconnecte', async () => {
    const agent = request.agent(app); // garde le cookie entre les requêtes, comme un navigateur
    await agent.post('/api/auth/villager').send({ villagerId: 'V-0042' }).expect(200);

    const me = await agent.get('/api/me').expect(200);
    expect(me.body.kind).toBe('villager');
    expect(me.body.villager).toMatchObject({ id: 'V-0042', source: 'history', orderCount: 42 });

    const orders = await agent.get('/api/me/orders?pageSize=5').expect(200);
    expect(orders.body).toMatchObject({ total: 42, page: 1, pageSize: 5 });
    expect(orders.body.items[0]).toMatchObject({ id: 'O-024203', productCount: 23, source: 'history' });

    const detail = await agent.get('/api/me/orders/O-024203').expect(200);
    expect(detail.body.items).toHaveLength(23);
    expect(detail.body.items[0]).toHaveProperty('name');

    await agent.post('/api/auth/logout').expect(204);
    const after = await agent.get('/api/me');
    expect(after.status).toBe(401);
    expect(after.body.error.code).toBe('not_signed_in');
  });

  it("ne montre pas la commande d'un autre villageois (404, comme si elle n'existait pas)", async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/villager').send({ villagerId: 'V-0001' }).expect(200);
    const res = await agent.get('/api/me/orders/O-024203');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('order_not_found');
  });
});

describe('sans connexion', () => {
  it('GET /api/me renvoie 401 not_signed_in', async () => {
    const res = await request(app).get('/api/me');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('not_signed_in');
  });

  it("l'historique est refusé", async () => {
    const res = await request(app).get('/api/me/orders');
    expect(res.status).toBe(401);
  });

  it('un cookie inventé ne connecte personne', async () => {
    const res = await request(app).get('/api/me').set('Cookie', 'fs_session=jeton-invente');
    expect(res.status).toBe(401);
  });
});

describe("connexion de l'équipe de Nook", () => {
  it('connecte le gérant avec son rôle', async () => {
    const agent = request.agent(app);
    const res = await agent.post('/api/auth/staff').send({ staffId: 'nook', password: config.staffPassword });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ kind: 'staff', staffId: 'nook', role: 'manager' });
    const me = await agent.get('/api/me').expect(200);
    expect(me.body).toEqual({ kind: 'staff', staff: { id: 'nook', displayName: 'Tom Nook', role: 'manager' } });
  });

  it("un membre de l'équipe n'a pas d'historique de villageois", async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/staff').send({ staffId: 'isabelle', password: config.staffPassword }).expect(200);
    const res = await agent.get('/api/me/orders');
    expect(res.status).toBe(401);
  });

  it('refuse un mauvais mot de passe sans dire si le compte existe', async () => {
    const wrongPassword = await request(app).post('/api/auth/staff').send({ staffId: 'nook', password: 'faux' });
    const unknownStaff = await request(app).post('/api/auth/staff').send({ staffId: 'blathers', password: 'faux' });
    expect(wrongPassword.status).toBe(401);
    expect(unknownStaff.status).toBe(401);
    expect(wrongPassword.body).toEqual(unknownStaff.body);
  });
});
