import { Router } from 'express';
import { checkStaffPassword, endSession, startSession } from '../auth.ts';
import { query } from '../db.ts';
import { ApiError, badRequest } from '../errors.ts';
import { disconnectSession } from '../realtime/hub.ts';

export const authRouter = Router();

// V-0001 à V-1000 (historique), V-1001+ (inscrits), V-S0001+ (simulateur) : CONTRACT.md, section 6
const VILLAGER_ID = /^V-(S?\d{4,})$/;

// POST /api/auth/villager { "villagerId": "V-0042" }
authRouter.post('/villager', async (req, res) => {
  const raw = typeof req.body?.villagerId === 'string' ? req.body.villagerId : '';
  const villagerId = raw.trim().toUpperCase();
  if (!VILLAGER_ID.test(villagerId)) {
    throw badRequest('invalid_villager_id', 'Un identifiant de villageois commence par V- suivi de 4 chiffres, par exemple V-0042');
  }
  const { rows: [villager] } = await query<{ id: string }>('SELECT id FROM villager WHERE id = $1', [villagerId]);
  if (!villager) {
    throw new ApiError(404, 'villager_not_found', `Aucun villageois avec l'identifiant ${villagerId}`);
  }
  await startSession(res, { kind: 'villager', villagerId: villager.id });
  res.json({ kind: 'villager', villagerId: villager.id });
});

const NAME_MAX = 40;

// POST /api/auth/signup { "displayName": "Tom" } (facultatif) : crée un villageois sans historique et le connecte (issue #20)
authRouter.post('/signup', async (req, res) => {
  const raw = req.body?.displayName;
  if (raw !== undefined && raw !== null && typeof raw !== 'string') {
    throw badRequest('invalid_parameter', 'displayName est un texte', { parameter: 'displayName' });
  }
  const displayName = typeof raw === 'string' ? raw.trim().replace(/\s+/g, ' ') : '';
  if (displayName.length > NAME_MAX) {
    throw badRequest('invalid_parameter', `Un prénom de ${NAME_MAX} caractères au plus`, { parameter: 'displayName' });
  }
  // Identifiant au format du contrat : V-1001, V-1002… ; préférences vides, premier passage à faire, aucun consentement
  const { rows: [villager] } = await query<{ id: string }>(
    `INSERT INTO villager (id, display_name, source, onboarding_done)
     VALUES ('V-' || lpad(nextval('villager_signup_seq')::text, 4, '0'), $1, 'signup', false)
     RETURNING id`,
    [displayName || null],
  );
  await startSession(res, { kind: 'villager', villagerId: villager.id });
  res.status(201).json({ kind: 'villager', villagerId: villager.id });
});

// POST /api/auth/staff { "staffId": "nook", "password": "…" }
authRouter.post('/staff', async (req, res) => {
  const staffId = typeof req.body?.staffId === 'string' ? req.body.staffId.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const { rows: [staff] } = await query<{ id: string; role: string }>(
    'SELECT id, role FROM staff WHERE id = $1', [staffId],
  );
  // Même erreur que l'identifiant ou le mot de passe soit faux : on ne révèle pas quels comptes existent
  if (!staff || !checkStaffPassword(password)) {
    throw new ApiError(401, 'invalid_credentials', 'Identifiant ou mot de passe incorrect');
  }
  await startSession(res, { kind: 'staff', staffId: staff.id });
  res.json({ kind: 'staff', staffId: staff.id, role: staff.role });
});

// POST /api/auth/logout
authRouter.post('/logout', async (req, res) => {
  // Les onglets connectés en temps réel perdent aussi leurs droits (issue #8)
  if (req.auth) disconnectSession(req.auth.sessionId);
  await endSession(req, res);
  res.status(204).end();
});
