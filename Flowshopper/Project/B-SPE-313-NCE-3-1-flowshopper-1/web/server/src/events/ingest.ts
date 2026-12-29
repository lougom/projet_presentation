// Réception d'un lot d'événements du navigateur (issue #7, CONTRACT.md section 4) :
// validation, consentement, villageois connecté, produits connus, puis stockage.
// Tout est stocké, même les rejets (avec leur raison), pour la vue « Flux de données » du back-office.
import { randomUUID } from 'node:crypto';
import type { Auth } from '../auth.ts';
import { query } from '../db.ts';
import { EVENT_TYPES, SERVER_ONLY_TYPES, validateEvent, type SiteEvent } from './schema.ts';
import { isSimulatorAccount } from './simulated.ts';

export type RejectReason =
  | 'invalid_schema' | 'unknown_type' | 'unknown_product' | 'unknown_villager' | 'consent_missing' | 'too_old';

const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_FUTURE_MS = 5 * 60 * 1000;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Tous les identifiants de produits cités dans un payload
function productIdsOf(payload: Record<string, unknown>): string[] {
  const ids: string[] = [];
  if (typeof payload.productId === 'string') ids.push(payload.productId);
  if (Array.isArray(payload.productIds)) ids.push(...payload.productIds.filter((id): id is string => typeof id === 'string'));
  if (Array.isArray(payload.items)) {
    for (const item of payload.items) if (typeof item?.productId === 'string') ids.push(item.productId);
  }
  return ids;
}

async function consentsOf(villagerId: string): Promise<Record<string, boolean>> {
  const { rows } = await query<{ purpose: string; granted: boolean }>(
    'SELECT purpose, granted FROM current_consent WHERE villager_id = $1', [villagerId],
  );
  return Object.fromEntries(rows.map((r) => [r.purpose, r.granted]));
}

/**
 * `visitorAnalytics` : le visiteur non connecté a accepté les statistiques (cookie fs_consent, issue #21).
 * Un visiteur n'envoie jamais d'événement de personnalisation (contrat, section 4).
 */
export async function ingestEvents(raw: unknown[], auth: Auth | undefined, { visitorAnalytics = false } = {}) {
  const villagerId = auth?.kind === 'villager' ? auth.villagerId : null;
  const consents = villagerId ? await consentsOf(villagerId) : {};
  // Compte du simulateur (V-S…) : tout est marqué simulé, même ouvert dans un vrai navigateur (#30)
  const simulatorSession = isSimulatorAccount(villagerId);

  // Produits cités par les événements valides, vérifiés en une seule requête
  const cited = new Set<string>();
  for (const e of raw) if (validateEvent(e)) productIdsOf((e as SiteEvent).payload).forEach((id) => cited.add(id));
  const known = new Set<string>();
  if (cited.size) {
    const { rows } = await query<{ id: string }>('SELECT id FROM product WHERE id = ANY($1)', [[...cited]]);
    rows.forEach((r) => known.add(r.id));
  }

  const now = Date.now();
  const rejected: { id: string; reason: RejectReason }[] = [];
  let accepted = 0;
  // Résumé pour le back-office en temps réel (pas renvoyé au navigateur)
  const lines: { id: string; type: string; status: 'accepted' | 'rejected'; reason?: RejectReason; simulated: boolean }[] = [];

  // Tout le lot est écrit en une seule requête (issue #38 : 20 allers-retours vers la base en moins par lot)
  const rows: {
    id: string; type: string; purpose: string; villagerId: string | null; sessionId: string; occurredAt: string; payload: string;
    simulated: boolean; status: 'accepted' | 'rejected'; reason: RejectReason | null; nextAttemptAt: string | null;
  }[] = [];

  for (const item of raw) {
    const e = item as Partial<SiteEvent> | null;
    let reason: RejectReason | null = null;

    if (!validateEvent(item)) {
      reason = typeof e?.type === 'string' && !EVENT_TYPES.includes(e.type) ? 'unknown_type' : 'invalid_schema';
    } else {
      const event = item as SiteEvent;
      const at = Date.parse(event.occurredAt);
      if (SERVER_ONLY_TYPES.has(event.type)) reason = 'invalid_schema';
      // Un navigateur ne parle que pour le villageois connecté (ou pour un visiteur : null)
      else if (event.villagerId !== villagerId) reason = 'invalid_schema';
      // Villageois : le consentement enregistré de la finalité. Visiteur : seulement des statistiques acceptées (#21)
      else if (villagerId ? consents[event.purpose] !== true : !(event.purpose === 'analytics' && visitorAnalytics)) reason = 'consent_missing';
      else if (now - at > MAX_AGE_MS || at - now > MAX_FUTURE_MS) reason = 'too_old';
      else if (productIdsOf(event.payload).some((id) => !known.has(id))) reason = 'unknown_product';
    }

    const id = typeof e?.id === 'string' && UUID.test(e.id) ? e.id : randomUUID();
    const occurredAt = typeof e?.occurredAt === 'string' && !Number.isNaN(Date.parse(e.occurredAt)) ? e.occurredAt : new Date(now).toISOString();

    if (reason) {
      rejected.push({ id, reason });
      lines.push({ id, type: typeof e?.type === 'string' ? e.type.slice(0, 64) : 'unknown', status: 'rejected', reason, simulated: e?.simulated === true });
      // Rejet gardé pour le back-office, sans villageois (rien ne prouve à qui il appartient)
      rows.push({
        id,
        type: typeof e?.type === 'string' ? e.type.slice(0, 64) : 'unknown',
        purpose: e?.purpose === 'analytics' ? 'analytics' : 'personalization',
        villagerId: null,
        sessionId: typeof e?.sessionId === 'string' ? e.sessionId.slice(0, 64) : 'unknown',
        occurredAt,
        payload: JSON.stringify(typeof e?.payload === 'object' && e?.payload !== null ? e.payload : {}),
        simulated: e?.simulated === true || simulatorSession,
        status: 'rejected',
        reason,
        nextAttemptAt: null,
      });
      continue;
    }

    const event = item as SiteEvent;
    rows.push({
      id: event.id, type: event.type, purpose: event.purpose, villagerId: event.villagerId, sessionId: event.sessionId,
      occurredAt: event.occurredAt, payload: JSON.stringify(event.payload), simulated: event.simulated || simulatorSession,
      status: 'accepted', reason: null,
      // Seuls les événements de personnalisation partent vers la reco
      nextAttemptAt: event.purpose === 'personalization' ? new Date(now).toISOString() : null,
    });
    accepted++;
    lines.push({ id: event.id, type: event.type, status: 'accepted', simulated: event.simulated });
  }

  if (rows.length > 0) {
    const column = <K extends keyof (typeof rows)[number]>(key: K) => rows.map((r) => r[key]);
    // Un id déjà reçu (renvoi après coupure réseau) est ignoré sans erreur : il compte comme accepté
    await query(
      `INSERT INTO event (id, type, purpose, villager_id, session_id, occurred_at, payload, simulated, status, reject_reason, next_attempt_at)
       SELECT * FROM unnest($1::text[], $2::text[], $3::text[], $4::text[], $5::text[], $6::timestamptz[], $7::jsonb[],
                            $8::boolean[], $9::text[], $10::text[], $11::timestamptz[])
       ON CONFLICT (id) DO NOTHING`,
      [
        column('id'), column('type'), column('purpose'), column('villagerId'), column('sessionId'), column('occurredAt'),
        column('payload'), column('simulated'), column('status'), column('reason'), column('nextAttemptAt'),
      ],
    );
  }

  return { accepted, rejected, lines };
}
