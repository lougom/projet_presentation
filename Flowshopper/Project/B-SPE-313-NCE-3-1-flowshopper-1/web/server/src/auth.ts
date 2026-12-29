// Sessions et contrôle d'accès (issue #6). Choix et limites : web/ARCHITECTURE.md, « Connexion ».
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { config } from './config.ts';
import { query } from './db.ts';
import { ApiError } from './errors.ts';

export type StaffRole = 'manager' | 'analyst';

export type Auth =
  | { kind: 'villager'; sessionId: string; villagerId: string }
  | { kind: 'staff'; sessionId: string; staffId: string; role: StaffRole };

declare global {
  namespace Express {
    interface Request {
      /** Rempli par loadSession quand le cookie correspond à une session valide */
      auth?: Auth;
    }
  }
}

export const SESSION_COOKIE = 'fs_session';
const SESSION_DAYS = { villager: 30, staff: 1 } as const;

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

// Lit un cookie dans l'en-tête Cookie, sans dépendance supplémentaire
export function readCookie(cookieHeader: string | undefined, name: string): string | undefined {
  for (const part of (cookieHeader ?? '').split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key !== name) continue;
    try { return decodeURIComponent(rest.join('=')); } catch { return undefined; } // cookie mal encodé = pas de session
  }
  return undefined;
}

// Crée une session et pose le cookie. Le jeton brut ne quitte jamais le navigateur et le serveur.
export async function startSession(
  res: Response,
  subject: { kind: 'villager'; villagerId: string } | { kind: 'staff'; staffId: string },
) {
  const token = randomBytes(32).toString('base64url');
  const days = SESSION_DAYS[subject.kind];
  await query(
    `INSERT INTO session (id, kind, villager_id, staff_id, expires_at)
     VALUES ($1, $2, $3, $4, now() + make_interval(days => $5))`,
    [
      hashToken(token),
      subject.kind,
      subject.kind === 'villager' ? subject.villagerId : null,
      subject.kind === 'staff' ? subject.staffId : null,
      days,
    ],
  );
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true, // inaccessible au JavaScript de la page
    sameSite: 'lax', // pas envoyé par un formulaire posté depuis un autre site
    secure: config.cookieSecure,
    path: '/',
    maxAge: days * 24 * 60 * 60 * 1000,
  });
}

export async function endSession(req: Request, res: Response) {
  if (req.auth) await query('DELETE FROM session WHERE id = $1', [req.auth.sessionId]);
  res.clearCookie(SESSION_COOKIE, { path: '/' });
}

// Retrouve la session d'un en-tête Cookie. Sert aux requêtes HTTP (loadSession) et à l'ouverture
// de la connexion WebSocket (realtime/hub.ts), qui n'a pas de req Express.
export async function authFromCookieHeader(cookieHeader: string | undefined): Promise<Auth | undefined> {
  const token = readCookie(cookieHeader, SESSION_COOKIE);
  if (!token) return undefined;
  const { rows: [row] } = await query<{
    id: string; kind: 'villager' | 'staff'; villager_id: string | null; staff_id: string | null; role: StaffRole | null;
  }>(
    `SELECT s.id, s.kind, s.villager_id, s.staff_id, st.role
     FROM session s LEFT JOIN staff st ON st.id = s.staff_id
     WHERE s.id = $1 AND s.expires_at > now()`,
    [hashToken(token)],
  );
  if (row?.kind === 'villager' && row.villager_id) {
    return { kind: 'villager', sessionId: row.id, villagerId: row.villager_id };
  }
  if (row?.kind === 'staff' && row.staff_id && row.role) {
    return { kind: 'staff', sessionId: row.id, staffId: row.staff_id, role: row.role };
  }
  return undefined;
}

// Middleware global : retrouve la session du cookie (s'il y en a une) et remplit req.auth.
export const loadSession: RequestHandler = async (req, _res, next) => {
  req.auth = await authFromCookieHeader(req.headers.cookie);
  next();
};

const notSignedIn = () => new ApiError(401, 'not_signed_in', 'Connexion requise');

// Réservé aux villageois connectés. Les routes /api/me/* ne prennent jamais d'identifiant dans l'URL :
// le villageois vient de la session, donc impossible de lire les données d'un autre (pas d'IDOR).
export function requireVillager(req: Request, _res: Response, next: NextFunction) {
  if (req.auth?.kind !== 'villager') throw notSignedIn();
  next();
}

// Réservé à l'équipe de Nook, avec les rôles autorisés (back-office).
export function requireStaff(...roles: StaffRole[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (req.auth?.kind !== 'staff') throw notSignedIn();
    if (roles.length && !roles.includes(req.auth.role)) {
      throw new ApiError(403, 'forbidden_role', `Rôle ${req.auth.role} non autorisé ici`, { allowed: roles });
    }
    next();
  };
}

// Comparaison en temps constant : la durée de la réponse ne révèle pas combien de caractères sont justes.
export function checkStaffPassword(password: string) {
  const a = Buffer.from(hashToken(password));
  const b = Buffer.from(hashToken(config.staffPassword));
  return timingSafeEqual(a, b);
}
