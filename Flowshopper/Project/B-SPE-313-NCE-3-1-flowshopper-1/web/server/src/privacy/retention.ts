// Durées de conservation (PRIVACY.md, section 1) appliquées par le serveur : au démarrage, puis une fois par jour.
import { query } from '../db.ts';

const EVERY_MS = 24 * 60 * 60 * 1000;

/** Supprime les événements statistiques de plus de 13 mois et les sessions expirées */
export async function applyRetention() {
  const analytics = await query("DELETE FROM event WHERE purpose = 'analytics' AND received_at < now() - interval '13 months'");
  const sessions = await query('DELETE FROM session WHERE expires_at < now()');
  return { analyticsEvents: analytics.rowCount ?? 0, sessions: sessions.rowCount ?? 0 };
}

export function startRetention() {
  void applyRetention().catch(() => {});
  const timer = setInterval(() => void applyRetention().catch(() => {}), EVERY_MS);
  timer.unref();
  return () => clearInterval(timer);
}
