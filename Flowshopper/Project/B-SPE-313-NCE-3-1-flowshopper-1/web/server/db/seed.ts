// Remplit la base à partir des CSV fournis (data/) : catalogue, villageois, historique d'achats.
// Ne fait rien si la base contient déjà le catalogue, sauf avec --force (tout est réimporté).
//   npm run db:seed            -> import si base vide
//   npm run db:seed -- --force -> vide et réimporte
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'csv-parse/sync';
import type { PoolClient } from 'pg';
import { pool } from '../src/db.ts';
import { config } from '../src/config.ts';
import { applyFrench } from './french.ts';

const BATCH = 5000;

type CsvRow = Record<string, string>;

const readCsv = (file: string): CsvRow[] =>
  parse(readFileSync(path.join(config.dataDir, file), 'utf8'), {
    columns: true, skip_empty_lines: true, trim: true, bom: true,
  });

const list = (value: string | undefined) =>
  (value ? value.split('|').map((s) => s.trim()).filter(Boolean) : []);
const num = (value: string | undefined) => (value === '' || value == null ? null : Number(value));

// Insertion par lots : une requête par colonne-tableau (unnest), bien plus rapide que ligne par ligne.
async function insertBatches<T>(
  client: PoolClient, sql: string, rows: T[], toColumns: (batch: T[]) => unknown[],
) {
  for (let i = 0; i < rows.length; i += BATCH) {
    await client.query(sql, toColumns(rows.slice(i, i + BATCH)));
  }
}
const col = <T, K extends keyof T>(rows: T[], key: K) => rows.map((r) => r[key]);

export async function seed({ force = false } = {}) {
  const client = await pool.connect();
  try {
    const { rows: [{ count }] } = await client.query<{ count: number }>('SELECT count(*)::int AS count FROM product');
    if (count > 0 && !force) {
      // Les noms français sont quand même remis à jour : une base remplie avant l'issue #63 les reçoit aussi.
      await applyFrench(client);
      console.log(`seed ignoré : ${count} produits déjà en base (--force pour réimporter), noms français à jour`);
      return;
    }

    const products = readCsv('flowshopper_catalog.csv');
    const villagers = readCsv('flowshopper_users.csv');
    const orderLines = readCsv('flowshopper_orders.csv');

    await client.query('BEGIN');
    if (force) {
      await client.query(`TRUNCATE order_item, customer_order, cart_item, event, consent,
        payment_webhook_event, product, villager, staff RESTART IDENTITY CASCADE`);
      await client.query('ALTER SEQUENCE villager_signup_seq RESTART WITH 1001');
    }

    // --- catalogue
    await client.query(
      `INSERT INTO product (id, name, brand, category, subcategory, description, size, unit,
         price_bells, unit_price_bells, unit_price_basis, labels, allergens, stock,
         energy_kcal, fat_g, saturated_fat_g, sugars_g, salt_g, protein_g, fiber_g, nutriscore)
       SELECT id, name, brand, category, subcategory, description, size, unit,
         price_bells, unit_price_bells, unit_price_basis,
         COALESCE(string_to_array(NULLIF(labels, ''), '|'), '{}'),
         string_to_array(NULLIF(allergens, ''), '|'), -- vide -> NULL (inconnu)
         stock,
         energy_kcal, fat_g, saturated_fat_g, sugars_g, salt_g, protein_g, fiber_g, NULLIF(nutriscore, '')
       FROM jsonb_to_recordset($1::jsonb) AS p(
         id text, name text, brand text, category text, subcategory text, description text,
         size numeric, unit text, price_bells int, unit_price_bells numeric, unit_price_basis text,
         labels text, allergens text, stock int, energy_kcal numeric, fat_g numeric,
         saturated_fat_g numeric, sugars_g numeric, salt_g numeric, protein_g numeric,
         fiber_g numeric, nutriscore text)`,
      [JSON.stringify(products.map((p) => ({
        ...p,
        size: num(p.size), price_bells: num(p.price_bells), unit_price_bells: num(p.unit_price_bells),
        stock: num(p.stock), energy_kcal: num(p.energy_kcal), fat_g: num(p.fat_g),
        saturated_fat_g: num(p.saturated_fat_g), sugars_g: num(p.sugars_g), salt_g: num(p.salt_g),
        protein_g: num(p.protein_g), fiber_g: num(p.fiber_g),
      })))],
    );

    // --- villageois de l'historique (préférences déclarées dans le CSV)
    await client.query(
      `INSERT INTO villager (id, source, declared_diets, declared_allergens, favorite_categories, onboarding_done)
       SELECT id, 'history', diets, allergens, categories, true
       FROM jsonb_to_recordset($1::jsonb) AS v(id text, diets text[], allergens text[], categories text[])`,
      [JSON.stringify(villagers.map((v) => ({
        id: v.user_id,
        diets: list(v.declared_diets),
        allergens: list(v.declared_allergens),
        categories: list(v.favorite_categories),
      })))],
    );

    // --- commandes de l'historique : une ligne CSV = un produit d'une commande
    const orders = new Map<string, { id: string; villager: string; number: number; date: string }>();
    for (const line of orderLines) {
      if (!orders.has(line.order_id)) {
        orders.set(line.order_id, {
          id: line.order_id, villager: line.user_id,
          number: Number(line.order_number), date: line.order_date,
        });
      }
    }
    await insertBatches(client,
      `INSERT INTO customer_order (id, villager_id, order_number, source, status, created_at, paid_at)
       SELECT id, villager, num, 'history', 'paid', d::timestamptz, d::timestamptz
       FROM unnest($1::text[], $2::text[], $3::int[], $4::date[]) AS o(id, villager, num, d)`,
      [...orders.values()],
      (rows) => [col(rows, 'id'), col(rows, 'villager'), col(rows, 'number'), col(rows, 'date')],
    );
    await insertBatches(client,
      `INSERT INTO order_item (order_id, product_id, quantity)
       SELECT * FROM unnest($1::text[], $2::text[], $3::int[])`,
      orderLines,
      (rows) => [col(rows, 'order_id'), col(rows, 'product_id'), rows.map((r) => Number(r.quantity))],
    );

    // --- équipe de Nook (comptes fictifs du back-office)
    await client.query(`INSERT INTO staff (id, display_name, role) VALUES
      ('nook', 'Tom Nook', 'manager'),
      ('isabelle', 'Isabelle', 'analyst')`);

    // --- noms et mots-clés français (issue #63)
    await applyFrench(client);

    await client.query('COMMIT');
    console.log(`seed terminé : ${products.length} produits, ${villagers.length} villageois, `
      + `${orders.size} commandes (${orderLines.length} lignes)`);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

if (import.meta.main ?? process.argv[1] === import.meta.filename) {
  seed({ force: process.argv.includes('--force') })
    .catch((err) => { console.error(`seed échoué : ${err.message}`); process.exitCode = 1; })
    .finally(() => pool.end());
}
