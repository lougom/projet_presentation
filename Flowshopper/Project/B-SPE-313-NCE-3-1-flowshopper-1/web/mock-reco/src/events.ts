// Réception des événements du site (CONTRACT.md, section 4, « Du site à la reco »), version mock.
// Le mock ne garde rien : il vérifie le strict nécessaire et répond comme la vraie reco (202).

export interface EventsSummary {
  accepted: number;
  rejected: { id: string; reason: string }[];
}

let received = 0;

export function summarizeEvents(events: unknown[], productIds: { has(id: string): boolean }): EventsSummary {
  const rejected: EventsSummary['rejected'] = [];
  for (const raw of events) {
    const event = raw as { id?: unknown; payload?: { productId?: unknown } } | null;
    const id = typeof event?.id === 'string' ? event.id : '';
    if (!id) {
      rejected.push({ id, reason: 'invalid_schema' });
      continue;
    }
    const productId = event?.payload?.productId;
    if (typeof productId === 'string' && !productIds.has(productId)) {
      rejected.push({ id, reason: 'unknown_product' });
    }
  }
  received += events.length;
  console.log(`[mock-reco] ${events.length} événement(s) reçu(s), ${received} depuis le démarrage`);
  return { accepted: events.length - rejected.length, rejected };
}
