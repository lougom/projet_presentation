// Client Stripe (issue #17). Créé à la première utilisation avec STRIPE_SECRET_KEY ; remplaçable dans les tests.
import Stripe from 'stripe';
import { config } from '../config.ts';

/** Ce que le site utilise de Stripe : de quoi le remplacer facilement par un faux dans les tests */
export type StripeClient = Pick<Stripe, 'checkout'>;

let client: StripeClient | null = null;

export const paymentsEnabled = () => Boolean(config.stripeSecretKey || client);

export function stripe(): StripeClient {
  client ??= new Stripe(config.stripeSecretKey, { timeout: 10_000, maxNetworkRetries: 2, ...apiHost() });
  return client;
}

function apiHost() {
  if (!config.stripeApiUrl) return {};
  const url = new URL(config.stripeApiUrl);
  return { host: url.hostname, port: url.port, protocol: url.protocol.replace(':', '') as 'http' | 'https' };
}

/** Tests uniquement : remplace le client Stripe (null pour revenir au vrai) */
export function setStripeClient(fake: StripeClient | null) {
  client = fake;
}

/** Vérifie la signature d'un webhook : lève une erreur si elle ne correspond pas au secret */
export function verifyWebhook(rawBody: Buffer, signature: string): Stripe.Event {
  return Stripe.webhooks.constructEvent(rawBody, signature, config.stripeWebhookSecret);
}

/** Erreurs qui veulent dire « Stripe injoignable ou en panne », pas « demande invalide » */
export function isStripeUnavailable(error: unknown) {
  return error instanceof Stripe.errors.StripeConnectionError
    || error instanceof Stripe.errors.StripeAPIError
    || error instanceof Stripe.errors.StripeRateLimitError
    || error instanceof Stripe.errors.StripeAuthenticationError;
}
