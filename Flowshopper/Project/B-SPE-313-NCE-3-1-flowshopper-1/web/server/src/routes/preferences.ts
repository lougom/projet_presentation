// Préférences déclarées par le villageois (issue #18, CONTRACT.md section 6, « Préférences déclarées »).
// Seul ce qu'il déclare est gardé et envoyé : jamais rien de déduit de ses achats, jamais un état de santé ou un handicap.
import { Router } from 'express';
import { requireVillager } from '../auth.ts';
import { config } from '../config.ts';
import { query } from '../db.ts';
import { badRequest } from '../errors.ts';
import { suggestionsStale } from '../realtime/notify.ts';

export const preferencesRouter = Router();
preferencesRouter.use(requireVillager);

// Valeurs du contrat (celles des CSV fournis)
export const DIETS = ['vegan', 'vegetarian', 'gluten_free'] as const;
export const ALLERGENS = ['celery', 'crustaceans', 'eggs', 'fish', 'gluten', 'milk', 'molluscs', 'mustard', 'nuts', 'peanuts', 'sesame', 'soy', 'sulphites'] as const;
export const FAVORITE_CATEGORIES = ['Bakery', 'Dairy & Eggs', 'Frozen', 'Fruits & Vegetables', 'Juices & Smoothies', 'Meat & Fish', 'Pantry', 'Snacks & Sweets', 'Water & Soft Drinks'] as const;
// Besoins d'affichage (« je vois mal », « je n'arrive pas à cliquer ») : des choix d'affichage, restent sur le site.
// Contraste renforcé et moins de mouvement : panneau « Affichage » (issue #28).
const DISPLAY_FLAGS = ['largeText', 'largeTargets', 'highContrast', 'reducedMotion'] as const;
// Taille du texte en % (« je vois mal ») ; largeText reste vrai dès qu'elle dépasse 100 %
const TEXT_SIZES = [100, 125, 150, 200];
type Display = Record<(typeof DISPLAY_FLAGS)[number], boolean> & { textSize: number };
const SUGGESTION_COUNTS = [3, 5];

interface Preferences {
  diets: string[];
  allergens: string[];
  favoriteCategories: string[];
  suggestionCount: number;
  display: Display;
}

// Une liste : seulement des valeurs du contrat, sans doublon. Absente = vide (tout est facultatif).
function listOf(body: Record<string, unknown>, field: string, allowed: readonly string[]): string[] {
  const value = body[field] ?? [];
  if (!Array.isArray(value) || value.some((v) => typeof v !== 'string' || !allowed.includes(v))) {
    throw badRequest('invalid_parameter', `${field} : valeurs possibles ${allowed.join(', ')}`, { parameter: field });
  }
  return [...new Set(value as string[])];
}

function parseSuggestionCount(body: Record<string, unknown>): number {
  const suggestionCount = body.suggestionCount ?? 5;
  if (!SUGGESTION_COUNTS.includes(suggestionCount as number)) {
    throw badRequest('invalid_parameter', 'suggestionCount vaut 3 ou 5', { parameter: 'suggestionCount' });
  }
  return suggestionCount as number;
}

function parseDisplay(body: Record<string, unknown>): Display {
  const display = (body.display ?? {}) as Record<string, unknown>;
  if (display === null || typeof display !== 'object' || Array.isArray(display)
    || DISPLAY_FLAGS.some((f) => display[f] !== undefined && typeof display[f] !== 'boolean')) {
    throw badRequest('invalid_parameter', `display : { ${DISPLAY_FLAGS.join(', ')} } en true ou false`, { parameter: 'display' });
  }
  if (display.textSize !== undefined && !TEXT_SIZES.includes(display.textSize as number)) {
    throw badRequest('invalid_parameter', `display.textSize vaut ${TEXT_SIZES.join(', ')}`, { parameter: 'display' });
  }
  return displayOf(display);
}

function displayOf(flags: Record<string, unknown>): Display {
  const textSize = TEXT_SIZES.includes(flags.textSize as number) ? (flags.textSize as number) : flags.largeText === true ? 125 : 100;
  const display = Object.fromEntries(DISPLAY_FLAGS.map((f) => [f, flags[f] === true])) as Record<(typeof DISPLAY_FLAGS)[number], boolean>;
  return { ...display, largeText: textSize > 100, textSize };
}

function parse(body: Record<string, unknown>): Preferences {
  return {
    diets: listOf(body, 'diets', DIETS),
    allergens: listOf(body, 'allergens', ALLERGENS),
    favoriteCategories: listOf(body, 'favoriteCategories', FAVORITE_CATEGORIES),
    suggestionCount: parseSuggestionCount(body),
    display: parseDisplay(body),
  };
}

/** Profil envoyé à la reco (contrat : PUT /villagers/{id}), seulement avec le consentement personnalisation */
export async function sendProfileToReco(villagerId: string, prefs: Preferences, source: 'history' | 'signup', fetchImpl: typeof fetch = fetch) {
  try {
    const response = await fetchImpl(`${config.recoApiUrl}/villagers/${encodeURIComponent(villagerId)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        diets: prefs.diets,
        allergens: prefs.allergens,
        favoriteCategories: prefs.favoriteCategories,
        suggestionCount: prefs.suggestionCount,
        source,
        updatedAt: new Date().toISOString(),
      }),
      signal: AbortSignal.timeout(config.recoTimeoutMs),
    });
    return response.ok;
  } catch {
    // Reco absente : les suggestions restent sûres, le site filtre lui-même les allergènes déclarés
    return false;
  }
}

/** Retrait du consentement personnalisation : la reco oublie le profil et les événements (contrat, section 6) */
export async function forgetProfileAtReco(villagerId: string, fetchImpl: typeof fetch = fetch) {
  try {
    const response = await fetchImpl(`${config.recoApiUrl}/villagers/${encodeURIComponent(villagerId)}/profile`, {
      method: 'DELETE',
      signal: AbortSignal.timeout(config.recoTimeoutMs),
    });
    return response.ok;
  } catch {
    return false;
  }
}

/** Consentement personnalisation accordé : la reco reçoit le profil déclaré actuel */
export async function sendCurrentProfileToReco(villagerId: string) {
  const { source, ...prefs } = await read(villagerId);
  return sendProfileToReco(villagerId, prefs, source);
}

const villagerOf = (req: { auth?: { kind: string; villagerId?: string } }) => req.auth!.villagerId!;

async function read(villagerId: string) {
  const { rows: [v] } = await query<{
    declared_diets: string[]; declared_allergens: string[]; favorite_categories: string[];
    display_prefs: { suggestionCount?: number } & Record<string, unknown>; onboarding_done: boolean; source: 'history' | 'signup';
  }>('SELECT declared_diets, declared_allergens, favorite_categories, display_prefs, onboarding_done, source FROM villager WHERE id = $1', [villagerId]);
  return {
    diets: v.declared_diets,
    allergens: v.declared_allergens,
    favoriteCategories: v.favorite_categories,
    suggestionCount: v.display_prefs.suggestionCount ?? 5,
    display: displayOf(v.display_prefs),
    onboardingDone: v.onboarding_done,
    source: v.source,
  };
}

// GET /api/me/preferences
preferencesRouter.get('/', async (req, res) => {
  const { source: _source, ...prefs } = await read(villagerOf(req));
  res.json(prefs);
});

// PUT /api/me/preferences : remplace toutes les préférences (le premier passage comme la page profil)
preferencesRouter.put('/', async (req, res) => {
  const villagerId = villagerOf(req);
  const prefs = parse(req.body ?? {});
  const { rows: [saved] } = await query<{ source: 'history' | 'signup' }>(
    `UPDATE villager SET declared_diets = $2, declared_allergens = $3, favorite_categories = $4,
       display_prefs = display_prefs || $5::jsonb, onboarding_done = true, updated_at = now()
     WHERE id = $1 RETURNING source`,
    [villagerId, prefs.diets, prefs.allergens, prefs.favoriteCategories,
      JSON.stringify({ suggestionCount: prefs.suggestionCount, ...prefs.display })],
  );

  const { rows: [consent] } = await query<{ granted: boolean }>(
    "SELECT granted FROM current_consent WHERE villager_id = $1 AND purpose = 'personalization'", [villagerId],
  );
  // Sans consentement : rien n'est envoyé ; les allergènes et régimes partent seulement dans chaque demande de suggestions
  const sentToReco = consent?.granted ? await sendProfileToReco(villagerId, prefs, saved.source) : false;
  // Les suggestions déjà affichées sont redemandées avec les nouvelles préférences (#8)
  suggestionsStale(villagerId, ['trending', 'dont_forget', 'similar', 'for_you', 'cold_start'], 'preferences');

  const { source: _source, ...current } = await read(villagerId);
  res.json({ ...current, sentToReco });
});

// PUT /api/me/preferences/display { display, suggestionCount } : panneau « Affichage » (issue #28).
// Seulement l'affichage : ne touche ni aux régimes ni au premier passage.
preferencesRouter.put('/display', async (req, res) => {
  const villagerId = villagerOf(req);
  const body = req.body ?? {};
  const display = parseDisplay(body);
  const suggestionCount = parseSuggestionCount(body);
  await query('UPDATE villager SET display_prefs = display_prefs || $2::jsonb, updated_at = now() WHERE id = $1', [
    villagerId, JSON.stringify({ suggestionCount, ...display }),
  ]);
  const { source, onboardingDone: _done, ...current } = await read(villagerId);
  const { rows: [consent] } = await query<{ granted: boolean }>(
    "SELECT granted FROM current_consent WHERE villager_id = $1 AND purpose = 'personalization'", [villagerId],
  );
  // Le nombre de suggestions fait partie du profil envoyé à la reco (contrat, section 6)
  const sentToReco = consent?.granted ? await sendProfileToReco(villagerId, current, source) : false;
  suggestionsStale(villagerId, ['trending', 'dont_forget', 'similar', 'for_you', 'cold_start'], 'preferences');
  res.json({ suggestionCount: current.suggestionCount, display: current.display, sentToReco });
});
