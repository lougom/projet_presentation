// Effacement d'un villageois (issue #29, CONTRACT.md section 6, « Effacement d'un villageois »).
// Côté site : profil, préférences, consentements, panier, sessions et événements supprimés ; commandes gardées sans lien.
// Côté reco : DELETE /villagers/{id}, réessayé (1, 5, 15 min, puis toutes les heures) jusqu'au 204.
import { config } from '../config.ts';
import { pool, query } from '../db.ts';
import { disconnectSession } from '../realtime/hub.ts';

const RETRY_MINUTES = [1, 5, 15];
const THEN_EVERY_MINUTES = 60;
const WORKER_EVERY_MS = 30_000;

const nextDelay = (attempts: number) => RETRY_MINUTES.at(attempts - 1) ?? THEN_EVERY_MINUTES;

/** Efface le villageois côté site, dans une seule transaction, et enregistre la demande pour la reco */
export async function eraseVillager(villagerId: string) {
  const client = await pool.connect();
  let sessions: string[] = [];
  try {
    await client.query('BEGIN');
    const { rows } = await client.query<{ id: string }>('SELECT id FROM session WHERE villager_id = $1', [villagerId]);
    sessions = rows.map((s) => s.id);
    // Commandes : gardées pour la comptabilité, détachées du profil (ON DELETE SET NULL)
    // Le reste part avec le villageois (ON DELETE CASCADE) : panier, consentements, événements, sessions, suggestions ignorées
    await client.query('DELETE FROM villager WHERE id = $1', [villagerId]);
    await client.query(
      `INSERT INTO villager_erasure (villager_id, next_attempt_at) VALUES ($1, now())
       ON CONFLICT (villager_id) DO UPDATE SET requested_at = now(), next_attempt_at = now(), confirmed_at = NULL, attempts = 0`,
      [villagerId],
    );
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
  // Les onglets ouverts en temps réel perdent la session tout de suite (#8)
  for (const id of sessions) disconnectSession(id);
  return sendErasure(villagerId);
}

/** Une tentative auprès de la reco. true = effacement confirmé (204, ou 404 : déjà inconnu) */
export async function sendErasure(villagerId: string, fetchImpl: typeof fetch = fetch): Promise<boolean> {
  let error: string | null = null;
  try {
    const response = await fetchImpl(`${config.recoApiUrl}/villagers/${encodeURIComponent(villagerId)}`, {
      method: 'DELETE',
      signal: AbortSignal.timeout(config.recoTimeoutMs),
    });
    if (response.status !== 204 && response.status !== 404 && !response.ok) error = `HTTP ${response.status}`;
  } catch (e) {
    error = (e as Error).message;
  }
  if (error === null) {
    await query('UPDATE villager_erasure SET confirmed_at = now(), next_attempt_at = NULL, last_error = NULL, attempts = attempts + 1 WHERE villager_id = $1', [villagerId]);
    return true;
  }
  await query(
    `UPDATE villager_erasure SET attempts = attempts + 1, last_error = $2,
       next_attempt_at = now() + make_interval(mins => $3)
     WHERE villager_id = $1`,
    [villagerId, error.slice(0, 200), nextDelay((await attemptsOf(villagerId)) + 1)],
  );
  return false;
}

async function attemptsOf(villagerId: string) {
  const { rows: [row] } = await query<{ attempts: number }>('SELECT attempts FROM villager_erasure WHERE villager_id = $1', [villagerId]);
  return row?.attempts ?? 0;
}

/** Réessaie les demandes dont l'heure est venue */
export async function retryErasures() {
  const { rows } = await query<{ villager_id: string }>(
    'SELECT villager_id FROM villager_erasure WHERE confirmed_at IS NULL AND next_attempt_at <= now() ORDER BY next_attempt_at LIMIT 20',
  );
  for (const { villager_id } of rows) await sendErasure(villager_id);
  return rows.length;
}

export function startErasureWorker() {
  const timer = setInterval(() => void retryErasures().catch(() => {}), WORKER_EVERY_MS);
  timer.unref();
  return () => clearInterval(timer);
}

/** Demandes pas encore confirmées par la reco (back-office) */
export async function pendingErasures() {
  const { rows } = await query<{ villager_id: string; requested_at: Date; attempts: number; last_error: string | null; next_attempt_at: Date | null }>(
    `SELECT villager_id, requested_at, attempts, last_error, next_attempt_at FROM villager_erasure
     WHERE confirmed_at IS NULL ORDER BY requested_at`,
  );
  return rows.map((r) => ({
    villagerId: r.villager_id, requestedAt: r.requested_at, attempts: r.attempts, lastError: r.last_error, nextAttemptAt: r.next_attempt_at,
  }));
}
