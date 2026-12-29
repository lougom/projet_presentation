// Durées de conservation appliquées par le serveur (PRIVACY.md, section 1). Base migrée et seedée requise.
import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { pool, query } from '../src/db.ts';
import { applyRetention } from '../src/privacy/retention.ts';

afterAll(() => pool.end());

async function insertEvent(purpose: 'analytics' | 'personalization', receivedAt: string) {
  const id = randomUUID();
  await query(
    `INSERT INTO event (id, type, purpose, villager_id, session_id, occurred_at, received_at, status)
     VALUES ($1, 'page_viewed', $2, NULL, 'retention-test', $3, $3, 'accepted')`,
    [id, purpose, receivedAt],
  );
  return id;
}

const exists = async (table: string, id: string) => (await query(`SELECT 1 FROM ${table} WHERE id = $1`, [id])).rowCount === 1;

describe('durées de conservation', () => {
  it('supprime les statistiques de plus de 13 mois, garde les plus récentes et la personnalisation', async () => {
    const old = await insertEvent('analytics', new Date(Date.now() - 14 * 30 * 24 * 3600e3).toISOString());
    const recent = await insertEvent('analytics', new Date(Date.now() - 12 * 30 * 24 * 3600e3).toISOString());
    const personalization = await insertEvent('personalization', new Date(Date.now() - 14 * 30 * 24 * 3600e3).toISOString());

    await applyRetention();

    expect(await exists('event', old)).toBe(false);
    expect(await exists('event', recent)).toBe(true);
    expect(await exists('event', personalization)).toBe(true);
    await query('DELETE FROM event WHERE id = ANY($1)', [[recent, personalization]]);
  });

  it('supprime les sessions expirées', async () => {
    const expired = `retention-${randomUUID()}`;
    const valid = `retention-${randomUUID()}`;
    await query(
      `INSERT INTO session (id, kind, villager_id, expires_at) VALUES ($1, 'villager', 'V-0001', now() - interval '1 day'), ($2, 'villager', 'V-0001', now() + interval '1 day')`,
      [expired, valid],
    );

    await applyRetention();

    expect(await exists('session', expired)).toBe(false);
    expect(await exists('session', valid)).toBe(true);
    await query('DELETE FROM session WHERE id = $1', [valid]);
  });
});
