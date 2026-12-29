// Applique dans l'ordre les fichiers db/migrations/NNN_nom.sql pas encore appliqués.
// Chaque migration tourne dans une transaction : elle passe en entier ou pas du tout.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { pool } from '../src/db.ts';

const migrationsDir = path.join(import.meta.dirname, 'migrations');

export async function migrate() {
  const client = await pool.connect();
  try {
    await client.query(`CREATE TABLE IF NOT EXISTS schema_migration (
      name TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`);
    const { rows } = await client.query<{ name: string }>('SELECT name FROM schema_migration');
    const applied = new Set(rows.map((r) => r.name));

    const files = readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort();
    for (const file of files) {
      if (applied.has(file)) continue;
      await client.query('BEGIN');
      try {
        await client.query(readFileSync(path.join(migrationsDir, file), 'utf8'));
        await client.query('INSERT INTO schema_migration (name) VALUES ($1)', [file]);
        await client.query('COMMIT');
        console.log(`migration appliquée : ${file}`);
      } catch (err) {
        await client.query('ROLLBACK');
        throw new Error(`migration ${file} échouée : ${(err as Error).message}`);
      }
    }
  } finally {
    client.release();
  }
}

if (import.meta.main ?? process.argv[1] === import.meta.filename) {
  migrate()
    .then(() => console.log('base à jour'))
    .catch((err) => { console.error(err.message); process.exitCode = 1; })
    .finally(() => pool.end());
}
