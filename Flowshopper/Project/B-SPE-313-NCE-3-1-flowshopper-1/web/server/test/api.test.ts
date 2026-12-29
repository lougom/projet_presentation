// Tests d'intégration de l'API : nécessitent une base migrée et seedée (DATABASE_URL).
import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.ts';
import { pool } from '../src/db.ts';
import type { Product } from '../src/routes/products.ts';

const app = createApp();
afterAll(() => pool.end());

describe('GET /api/health', () => {
  it('répond ok quand la base est joignable', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', database: 'ok' });
  });
});

describe('GET /api/products', () => {
  it('renvoie une page de produits au format { items, total, page, pageSize }', async () => {
    const res = await request(app).get('/api/products?pageSize=5');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ total: 896, page: 1, pageSize: 5 });
    expect(res.body.items).toHaveLength(5);
    expect(res.body.items[0]).toMatchObject({ id: 'FS-0001', priceBells: 173 });
  });

  it('renvoie la bonne page', async () => {
    const res = await request(app).get('/api/products?page=2&pageSize=5');
    expect(res.body.page).toBe(2);
    expect(res.body.items[0].id).toBe('FS-0006');
  });

  it('filtre par sous-catégorie et recherche texte', async () => {
    const res = await request(app).get('/api/products?subcategory=Bakery&q=baguette');
    expect(res.status).toBe(200);
    expect(res.body.items.length).toBeGreaterThan(0);
    for (const p of res.body.items as Product[]) {
      expect(p.subcategory).toBe('Bakery');
      expect(`${p.name} ${p.brand}`.toLowerCase()).toContain('baguette');
    }
  });

  it("refuse un pageSize invalide avec le format d'erreur commun", async () => {
    const res = await request(app).get('/api/products?pageSize=1000');
    expect(res.status).toBe(400);
    expect(res.body.error).toMatchObject({ code: 'invalid_parameter', details: { parameter: 'pageSize' } });
  });
});

describe('GET /api/products/:id', () => {
  it('renvoie un produit avec ses allergènes', async () => {
    const res = await request(app).get('/api/products/FS-0002');
    expect(res.status).toBe(200);
    expect(res.body.allergens).toEqual(['eggs', 'gluten', 'milk']);
  });

  it('renvoie allergens: null quand le champ du CSV est vide (inconnu)', async () => {
    // Les 102 fruits et légumes ont tous un champ allergènes vide dans le CSV
    const res = await request(app).get('/api/products?subcategory=Fruits%20%26%20Vegetables&pageSize=100');
    expect(res.body.total).toBe(102);
    for (const p of res.body.items as Product[]) expect(p.allergens).toBeNull();
  });

  it('renvoie 404 product_not_found', async () => {
    const res = await request(app).get('/api/products/FS-9999');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('product_not_found');
  });
});

describe('GET /api/products : recherche et filtres (#11)', () => {
  const all = async (query: string) => {
    const res = await request(app).get(`/api/products?pageSize=100&${query}`);
    expect(res.status).toBe(200);
    return res.body as { items: Product[]; total: number };
  };

  it('cherche aussi dans la description', async () => {
    const { items } = await all('q=crackly');
    expect(items.map((p) => p.id)).toContain('FS-0001');
  });

  it('classe en premier les produits dont le nom contient le mot', async () => {
    const { items } = await all('q=bread');
    const firstDescriptionOnly = items.findIndex((p) => !p.name.toLowerCase().includes('bread'));
    expect(firstDescriptionOnly).toBeGreaterThan(0);
    for (const p of items.slice(firstDescriptionOnly)) expect(p.name.toLowerCase()).not.toContain('bread');
  });

  it('prend % au pied de la lettre', async () => {
    const { items, total } = await all('q=%25');
    expect(total).toBeLessThan(896);
    for (const p of items) expect(`${p.nameFr} ${p.name} ${p.brand} ${p.description}`).toContain('%');
  });

  it('filtre par régime, un végétalien comptant comme végétarien', async () => {
    const { items } = await all('diet=vegetarian');
    expect(items.length).toBeGreaterThan(0);
    for (const p of items) expect(p.labels.some((l) => l === 'vegetarian' || l === 'vegan')).toBe(true);
  });

  it('exclut les allergènes demandés et les allergènes inconnus', async () => {
    const { items, total } = await all('excludeAllergens=gluten,milk&category=Food');
    expect(total).toBeGreaterThan(0);
    for (const p of items) {
      expect(p.allergens).not.toBeNull();
      expect(p.allergens).not.toContain('gluten');
      expect(p.allergens).not.toContain('milk');
    }
  });

  it('garde un Nutri-Score minimum et un prix maximum', async () => {
    const { items } = await all('nutriscore=B&maxPrice=200');
    expect(items.length).toBeGreaterThan(0);
    for (const p of items) {
      expect(['A', 'B']).toContain(p.nutriscore);
      expect(p.priceBells).toBeLessThanOrEqual(200);
    }
  });

  it('trie par prix', async () => {
    const { items } = await all('subcategory=Bakery&sort=-price');
    const prices = items.map((p) => p.priceBells);
    expect(prices).toEqual([...prices].sort((a, b) => b - a));
  });

  it.each([
    ['diet=keto', 'diet'],
    ['excludeAllergens=lupin', 'excludeAllergens'],
    ['nutriscore=F', 'nutriscore'],
    ['maxPrice=-1', 'maxPrice'],
    ['sort=name', 'sort'],
  ])('refuse %s', async (query, parameter) => {
    const res = await request(app).get(`/api/products?${query}`);
    expect(res.status).toBe(400);
    expect(res.body.error).toMatchObject({ code: 'invalid_parameter', details: { parameter } });
  });
});

describe('GET /api/products : noms et recherche en français (#63)', () => {
  const search = async (q: string) => {
    const res = await request(app).get(`/api/products?pageSize=100&q=${encodeURIComponent(q)}`);
    expect(res.status).toBe(200);
    return res.body as { items: Product[]; total: number };
  };

  it('renvoie le nom français à côté du nom d\'origine', async () => {
    const res = await request(app).get('/api/products/FS-0001');
    expect(res.body).toMatchObject({ name: 'Coral Bay Gourmet Baguette 1 piece', nameFr: 'Coral Bay Gourmet Baguette 1 pièce' });
  });

  it('traduit les lots et toutes les références du catalogue', async () => {
    const res = await request(app).get('/api/products?pageSize=100&subcategory=Bakery');
    const muffins = (res.body.items as Product[]).find((p) => p.id === 'FS-0004')!;
    expect(muffins.nameFr).toBe('Driftwood Farms Muffins aux myrtilles lot de 4');
    const { rows: [{ missing }] } = await pool.query<{ missing: number }>('SELECT count(*)::int AS missing FROM product WHERE name_fr IS NULL');
    expect(missing).toBe(0);
  });

  it.each([
    ['pain', 'FS-0001'],
    ['lait', null],
    ['riz', null],
  ])('« %s » trouve des produits en français', async (q, expectedId) => {
    const { items } = await search(q);
    expect(items.length).toBeGreaterThan(0);
    expect(items[0].nameFr!.toLowerCase()).toContain(q);
    if (expectedId) expect(items.map((p) => p.id)).toContain(expectedId);
  });

  it('ignore les accents et les ligatures', async () => {
    const withoutAccent = await search('oeufs');
    const withAccent = await search('Œufs');
    expect(withoutAccent.total).toBeGreaterThan(0);
    expect(withoutAccent.total).toBe(withAccent.total);
    expect(withoutAccent.items[0].nameFr).toMatch(/Œufs/);
  });

  it('trouve un produit par mot-clé (« pain » pour la baguette)', async () => {
    const { items } = await search('pain');
    expect(items.map((p) => p.id)).toContain('FS-0001');
  });

  it('garde la recherche en anglais', async () => {
    const { items } = await search('bread');
    expect(items[0].name.toLowerCase()).toContain('bread');
  });
});

describe('routes inconnues', () => {
  it('renvoie 404 route_not_found en JSON', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('route_not_found');
  });
});
