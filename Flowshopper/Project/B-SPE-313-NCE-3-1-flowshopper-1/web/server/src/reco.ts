// Appels du site à l'API de recommandation (CONTRACT.md, sections 5 et 8).
// La boutique ne dépend jamais de la reco : réponse trop lente, en erreur ou mal formée = aucune suggestion.
import { randomUUID } from 'node:crypto';
import { config } from './config.ts';

// Listes que le site peut demander. « usual » (vos produits habituels) est une liste à part pour le site,
// mais compte comme la feature « trending » dans les événements (CONTRACT.md, section 4).
export const FEATURES = ['trending', 'usual', 'dont_forget', 'similar', 'for_you', 'cold_start'] as const;
export type Feature = (typeof FEATURES)[number];
export type ContractFeature = Exclude<Feature, 'usual'>;

// Route de l'API reco pour chaque liste
const PATHS: Record<Feature, string> = {
  trending: '/reco/popular',
  usual: '/reco/usual',
  dont_forget: '/reco/buy-again',
  similar: '/reco/similar',
  for_you: '/reco/for-you',
  cold_start: '/reco/cold-start',
};

export const contractFeature = (feature: Feature): ContractFeature => (feature === 'usual' ? 'trending' : feature);

// Listes qui demandent un villageois ayant accepté la personnalisation
export const PERSONAL: readonly Feature[] = ['usual', 'dont_forget', 'for_you'];

export interface RecoItem {
  productId: string;
  reason: string;
}

export interface RecoList {
  requestId: string;
  items: RecoItem[];
}

const isItem = (item: unknown): item is RecoItem =>
  typeof item === 'object' && item !== null
  && typeof (item as RecoItem).productId === 'string'
  && typeof (item as RecoItem).reason === 'string' && (item as RecoItem).reason.trim() !== '';

export async function fetchRecommendations(
  feature: Feature,
  params: Record<string, string | undefined>,
  fetchImpl: typeof fetch = fetch,
): Promise<RecoList | null> {
  const url = new URL(PATHS[feature], config.recoApiUrl);
  // Paramètres en snake_case, comme l'API de Louis (villager_id, product_id…)
  for (const [key, value] of Object.entries(params)) if (value) url.searchParams.set(snakeCase(key), value);
  try {
    const response = await fetchImpl(url, { signal: AbortSignal.timeout(config.recoTimeoutMs) });
    if (!response.ok) return null;
    return readList(await response.json());
  } catch {
    return null;
  }
}

const snakeCase = (key: string) => key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);

// Réponse de la reco : la liste de l'API de Louis ([{ product_id, score, reason }]),
// ou l'enveloppe { requestId, items } du mock. Sans requestId, le site en crée un :
// il relie l'affichage, le clic, l'ajout et le rejet d'une même liste (contrat, section 4).
function readList(body: unknown): RecoList | null {
  const envelope = Array.isArray(body) ? null : (body as { requestId?: unknown; items?: unknown } | null);
  const raw = Array.isArray(body) ? body : envelope?.items;
  if (!Array.isArray(raw)) return null;
  const items = raw
    .map((item) => {
      const row = (item ?? {}) as { productId?: unknown; product_id?: unknown; reason?: unknown };
      return { productId: row.productId ?? row.product_id, reason: row.reason };
    })
    .filter(isItem);
  const requestId = typeof envelope?.requestId === 'string' ? envelope.requestId : randomUUID();
  return { requestId, items };
}

// Recherche réordonnée (feature search_reorder) : la reco renvoie les mêmes produits, les plus probables d'abord.
// Ses identifiants inconnus ou en double sont ignorés et les résultats qu'elle oublie gardent leur ordre, à la suite :
// la reco change l'ordre, jamais le contenu de la recherche.
export async function reorderSearch(
  body: { villagerId: string; query: string; productIds: string[] },
  fetchImpl: typeof fetch = fetch,
): Promise<{ requestId: string; productIds: string[] } | null> {
  try {
    const response = await fetchImpl(new URL('/reco/search-reorder', config.recoApiUrl), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // Corps en snake_case, comme les paramètres (contrat, section 5)
      body: JSON.stringify({ villager_id: body.villagerId, query: body.query, product_ids: body.productIds }),
      signal: AbortSignal.timeout(config.recoTimeoutMs),
    });
    if (!response.ok) return null;
    const list = readList(await response.json());
    if (!list) return null;
    const known = new Set(body.productIds);
    const ordered = new Set<string>();
    for (const { productId } of list.items) if (known.has(productId)) ordered.add(productId);
    for (const id of body.productIds) ordered.add(id);
    return { requestId: list.requestId, productIds: [...ordered] };
  } catch {
    return null;
  }
}
