// Ruptures signalées à la reco (contrat, « Stock en direct »)
import { afterAll, describe, expect, it } from 'vitest';
import { pool } from '../src/db.ts';
import { reportAvailability } from '../src/recoStock.ts';

afterAll(() => pool.end());

describe('reportAvailability', () => {
  it('envoie PUT /products/:id/availability au format du contrat', async () => {
    let call: { url: string; init: RequestInit } | undefined;
    const ok = await reportAvailability('FS-0001', 0, (async (url: string, init: RequestInit) => {
      call = { url, init };
      return new Response(null, { status: 204 });
    }) as typeof fetch);
    expect(ok).toBe(true);
    expect(call!.url).toMatch(/\/products\/FS-0001\/availability$/);
    expect(call!.init.method).toBe('PUT');
    const body = JSON.parse(String(call!.init.body));
    expect(body).toMatchObject({ available: false, stock: 0 });
    expect(Date.parse(body.updatedAt)).not.toBeNaN();
  });

  it('reco absente ou en erreur : false, sans faire échouer la vente', async () => {
    expect(await reportAvailability('FS-0001', 3, (async () => new Response(null, { status: 404 })) as typeof fetch)).toBe(false);
    expect(await reportAvailability('FS-0001', 3, (async () => { throw new TypeError('fetch failed'); }) as typeof fetch)).toBe(false);
  });
});
