// Format de l'API de Louis (reco/flowshopper_IA) : listes en snake_case, sans requestId. Pas de base requise.
import { describe, expect, it } from 'vitest';
import { fetchRecommendations, reorderSearch } from '../src/reco.ts';

const respond = (body: unknown, seen: URL[] = []) =>
  (async (url: URL | string | Request) => {
    seen.push(new URL(String(url)));
    return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }) as typeof fetch;

describe('fetchRecommendations', () => {
  it('lit la liste de Louis et crée le requestId ; paramètres en snake_case', async () => {
    const seen: URL[] = [];
    const list = await fetchRecommendations(
      'dont_forget',
      { villagerId: 'V-0001', productId: 'FS-0001', k: '4', favoriteCategories: 'Bakery' },
      respond([{ product_id: 'FS-0012', score: 2, reason: 'Acheté à 2 dates sur vos 2 : Pain' }, { product_id: 'FS-0013', score: 1, reason: '' }], seen),
    );
    expect(list?.items).toEqual([{ productId: 'FS-0012', reason: 'Acheté à 2 dates sur vos 2 : Pain' }]);
    expect(list?.requestId).toMatch(/^[0-9a-f-]{36}$/);
    expect(seen[0].pathname).toBe('/reco/buy-again');
    expect(Object.fromEntries(seen[0].searchParams)).toEqual({ villager_id: 'V-0001', product_id: 'FS-0001', k: '4', favorite_categories: 'Bakery' });
  });

  it("garde l'enveloppe { requestId, items } du mock", async () => {
    const list = await fetchRecommendations('trending', {}, respond({ requestId: 'req-1', items: [{ productId: 'FS-0001', reason: 'Populaire' }] }));
    expect(list).toEqual({ requestId: 'req-1', items: [{ productId: 'FS-0001', reason: 'Populaire' }] });
  });

  it('une réponse mal formée ne donne aucune suggestion', async () => {
    expect(await fetchRecommendations('trending', {}, respond({ detail: 'Modèle indisponible' }))).toBeNull();
  });
});

describe('reorderSearch', () => {
  it('accepte aussi une liste en snake_case', async () => {
    const result = await reorderSearch(
      { villagerId: 'V-0001', query: 'pain', productIds: ['FS-0001', 'FS-0002'] },
      respond([{ product_id: 'FS-0002', reason: 'Vous l’avez acheté' }]),
    );
    expect(result?.productIds).toEqual(['FS-0002', 'FS-0001']);
  });
});
