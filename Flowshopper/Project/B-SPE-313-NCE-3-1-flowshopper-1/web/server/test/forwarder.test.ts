// Transmission des événements à la reco (issue #7), contre une fausse reco locale.
import { randomUUID } from 'node:crypto';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { config } from '../src/config.ts';
import { pool, query } from '../src/db.ts';
import { forwardOnce } from '../src/events/forwarder.ts';

// Fausse reco : son comportement change selon le test
let behaviour: 'accept' | 'reject-first' | 'down' = 'accept';
let received: { id: string }[][] = [];
let reco: Server;

beforeAll(async () => {
  reco = createServer(async (req, res) => {
    let body = '';
    for await (const chunk of req) body += chunk;
    const events = JSON.parse(body).events as { id: string }[];
    received.push(events);
    if (behaviour === 'down') {
      res.writeHead(503).end();
      return;
    }
    const rejected = behaviour === 'reject-first' ? [{ id: events[0].id, reason: 'unknown_product' }] : [];
    res.writeHead(202, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ accepted: events.length - rejected.length, rejected }));
  });
  await new Promise<void>((resolve) => reco.listen(0, resolve));
  config.recoApiUrl = `http://localhost:${(reco.address() as AddressInfo).port}`;
});

afterAll(async () => {
  reco.close();
  await pool.end();
});

beforeEach(async () => {
  behaviour = 'accept';
  received = [];
  await query('TRUNCATE event');
});

async function insertEvent(purpose: 'personalization' | 'analytics' = 'personalization') {
  const id = randomUUID();
  await query(
    `INSERT INTO event (id, type, purpose, villager_id, session_id, occurred_at, payload, status, next_attempt_at)
     VALUES ($1, $2, $3, 'V-0042', $4, now(), $5, 'accepted', $6)`,
    [
      id,
      purpose === 'personalization' ? 'product_viewed' : 'page_viewed',
      purpose,
      randomUUID(),
      JSON.stringify(purpose === 'personalization' ? { productId: 'FS-0001', source: 'catalog' } : { page: 'home' }),
      purpose === 'personalization' ? new Date() : null,
    ],
  );
  return id;
}

const row = async (id: string) =>
  (await query('SELECT status, attempts, reject_reason, last_error, forwarded_at, next_attempt_at FROM event WHERE id = $1', [id])).rows[0];

describe('forwardOnce', () => {
  it('envoie les événements de personnalisation en un lot, au format du contrat', async () => {
    const a = await insertEvent();
    const b = await insertEvent();
    const page = await insertEvent('analytics');

    expect(await forwardOnce()).toEqual({ sent: 2, rejected: 0, retried: 0, failed: 0 });
    expect(received).toHaveLength(1);
    expect(received[0].map((e) => e.id).sort()).toEqual([a, b].sort());
    expect(received[0][0]).toMatchObject({ type: 'product_viewed', purpose: 'personalization', villagerId: 'V-0042' });
    expect(await row(a)).toMatchObject({ status: 'sent', attempts: 1 });
    expect((await row(a)).forwarded_at).not.toBeNull();
    // analytics : jamais envoyé
    expect(await row(page)).toMatchObject({ status: 'accepted', attempts: 0 });

    // Rien de plus à envoyer au passage suivant
    expect(await forwardOnce()).toEqual({ sent: 0, rejected: 0, retried: 0, failed: 0 });
  });

  it('garde la raison quand la reco rejette un événement, et marque les autres comme envoyés', async () => {
    behaviour = 'reject-first';
    const first = await insertEvent();
    await new Promise((resolve) => setTimeout(resolve, 5)); // ordre d'envoi garanti par occurred_at
    const second = await insertEvent();
    expect(await forwardOnce()).toEqual({ sent: 1, rejected: 1, retried: 0, failed: 0 });
    expect(await row(first)).toMatchObject({ status: 'rejected', reject_reason: 'unknown_product' });
    expect(await row(second)).toMatchObject({ status: 'sent' });
  });

  it('reco en panne : rien ne casse, on réessaie plus tard, puis on abandonne après 5 échecs', async () => {
    behaviour = 'down';
    const id = await insertEvent();

    expect(await forwardOnce()).toEqual({ sent: 0, rejected: 0, retried: 1, failed: 0 });
    let r = await row(id);
    expect(r).toMatchObject({ status: 'accepted', attempts: 1, last_error: 'HTTP 503' });
    // Prochaine tentative dans environ 1 minute
    const delay = new Date(r.next_attempt_at).getTime() - Date.now();
    expect(delay).toBeGreaterThan(50_000);
    expect(delay).toBeLessThan(70_000);

    // Pas encore l'heure : rien n'est renvoyé
    expect(await forwardOnce()).toEqual({ sent: 0, rejected: 0, retried: 0, failed: 0 });

    // On avance l'horloge en rendant l'événement dû à chaque fois
    for (let attempt = 2; attempt <= 5; attempt++) {
      await query('UPDATE event SET next_attempt_at = now() WHERE id = $1', [id]);
      await forwardOnce();
    }
    r = await row(id);
    expect(r).toMatchObject({ status: 'failed', attempts: 5, next_attempt_at: null });
  });

  it('reco injoignable (aucun serveur) : même comportement', async () => {
    const saved = config.recoApiUrl;
    config.recoApiUrl = 'http://localhost:1';
    const id = await insertEvent();
    expect(await forwardOnce()).toMatchObject({ retried: 1 });
    expect((await row(id)).last_error).toMatch(/fetch failed|ECONNREFUSED|TypeError/);
    config.recoApiUrl = saved;
  });
});
