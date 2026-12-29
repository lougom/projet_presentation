// Pseudonymes des villageois dans le back-office (issue #32, PRIVACY.md section 4).
// P-xxxxxxxx = HMAC-SHA256(identifiant, clé secrète) : stable (le même villageois garde le même pseudonyme),
// mais impossible à retrouver sans la clé, qui ne quitte jamais le serveur.
import { createHmac } from 'node:crypto';
import { config } from '../config.ts';
import { query } from '../db.ts';

export const PSEUDONYM_PATTERN = /^P-[0-9A-F]{10}$/;

export function pseudonymOf(villagerId: string): string;
export function pseudonymOf(villagerId: string | null): string | null;
export function pseudonymOf(villagerId: string | null) {
  if (!villagerId) return null;
  return `P-${createHmac('sha256', config.pseudonymSecret).update(villagerId).digest('hex').slice(0, 10).toUpperCase()}`;
}

/** Identifiant derrière un pseudonyme, ou null. Seul le serveur fait ce chemin, jamais le navigateur. */
export async function villagerIdOf(pseudonym: string): Promise<string | null> {
  if (!PSEUDONYM_PATTERN.test(pseudonym)) return null;
  const { rows } = await query<{ id: string }>('SELECT id FROM villager');
  return rows.find((r) => pseudonymOf(r.id) === pseudonym)?.id ?? null;
}
