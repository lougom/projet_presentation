// Transmission des événements à la reco (issue #7, CONTRACT.md section 4, « Du site à la reco »).
// Tourne en tâche de fond : la navigation des villageois ne l'attend jamais.
import { eventsReceived } from '../realtime/notify.ts';
import { config } from '../config.ts';
import { pool } from '../db.ts';

const BATCH = 100;
const TIMEOUT_MS = 2000;
// Délai avant la tentative suivante, après 1, 2, 3, 4 échecs ; au 5e échec, l'événement passe en « failed »
const RETRY_MINUTES = [1, 5, 15, 60];
const MAX_ATTEMPTS = RETRY_MINUTES.length + 1;

interface Row {
  id: string; type: string; purpose: string; villager_id: string | null; session_id: string;
  occurred_at: Date; payload: Record<string, unknown>; simulated: boolean; attempts: number;
}

type Fetch = typeof fetch;

// Un passage : prend jusqu'à 100 événements dont l'heure est venue et les envoie en un seul lot.
export async function forwardOnce(fetchImpl: Fetch = fetch) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // SKIP LOCKED : deux passages en même temps ne prennent jamais les mêmes événements
    const { rows } = await client.query<Row>(
      `SELECT id, type, purpose, villager_id, session_id, occurred_at, payload, simulated, attempts
       FROM event
       WHERE status = 'accepted' AND purpose = 'personalization' AND next_attempt_at <= now()
       ORDER BY occurred_at
       LIMIT $1
       FOR UPDATE SKIP LOCKED`,
      [BATCH],
    );
    if (rows.length === 0) {
      await client.query('COMMIT');
      return { sent: 0, rejected: 0, retried: 0, failed: 0 };
    }

    // Même format que celui reçu du navigateur (contrat, section 4)
    const events = rows.map((r) => ({
      id: r.id, type: r.type, purpose: r.purpose, occurredAt: r.occurred_at.toISOString(),
      villagerId: r.villager_id, sessionId: r.session_id, simulated: r.simulated, payload: r.payload,
    }));

    let error: string | null = null;
    let rejectedByReco = new Map<string, string>();
    try {
      const response = await fetchImpl(`${config.recoApiUrl}/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ events }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (response.status === 202) {
        const body = (await response.json().catch(() => ({}))) as { rejected?: { id: string; reason: string }[] };
        rejectedByReco = new Map((body.rejected ?? []).map((r) => [r.id, r.reason]));
      } else {
        error = `HTTP ${response.status}`;
      }
    } catch (err) {
      error = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
    }

    const ids = rows.map((r) => r.id);
    if (!error) {
      const rejectedIds = [...rejectedByReco.keys()];
      await client.query(
        `UPDATE event SET status = 'sent', forwarded_at = now(), attempts = attempts + 1, next_attempt_at = NULL, last_error = NULL
         WHERE id = ANY($1) AND NOT (id = ANY($2))`,
        [ids, rejectedIds],
      );
      for (const [id, reason] of rejectedByReco) {
        await client.query(
          `UPDATE event SET status = 'rejected', reject_reason = $2, attempts = attempts + 1, next_attempt_at = NULL
           WHERE id = $1 AND id = ANY($3)`,
          [id, reason, ids],
        );
      }
      await client.query('COMMIT');
      return { sent: ids.length - rejectedByReco.size, rejected: rejectedByReco.size, retried: 0, failed: 0 };
    }

    // Reco injoignable ou en erreur : on réessaiera plus tard, la boutique continue normalement
    let failed = 0;
    for (const r of rows) {
      const attempts = r.attempts + 1;
      if (attempts >= MAX_ATTEMPTS) {
        failed++;
        await client.query(
          `UPDATE event SET status = 'failed', attempts = $2, last_error = $3, next_attempt_at = NULL WHERE id = $1`,
          [r.id, attempts, error],
        );
      } else {
        await client.query(
          `UPDATE event SET attempts = $2, last_error = $3, next_attempt_at = now() + make_interval(mins => $4) WHERE id = $1`,
          [r.id, attempts, error, RETRY_MINUTES[attempts - 1]],
        );
      }
    }
    await client.query('COMMIT');
    // Alerte du back-office (issue #41) : des événements ne partiront plus vers la reco sans le gérant
    if (failed > 0) eventsReceived([], failed);
    return { sent: 0, rejected: 0, retried: rows.length - failed, failed };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// Lance un passage toutes les 5 s (sans jamais en lancer deux en même temps).
export function startForwarder(intervalMs = 5000) {
  let running = false;
  const timer = setInterval(async () => {
    if (running) return;
    running = true;
    try {
      const result = await forwardOnce();
      if (result.retried || result.failed) {
        console.warn(`reco injoignable : ${result.retried} événement(s) en attente, ${result.failed} abandonné(s)`);
      }
    } catch (err) {
      console.error('envoi des événements à la reco :', err);
    } finally {
      running = false;
    }
  }, intervalMs);
  timer.unref(); // n'empêche pas l'arrêt du serveur
  return () => clearInterval(timer);
}
