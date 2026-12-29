// Toute la configuration vient des variables d'environnement (voir web/.env.example).
// Aucune valeur propre à une machine dans le code : le projet doit tourner ailleurs sans modification.
import path from 'node:path';

const serverDir = path.resolve(import.meta.dirname, '..');

export const config = {
  port: Number(process.env.PORT ?? 3000),
  databaseUrl:
    process.env.DATABASE_URL ?? 'postgres://flowshopper:flowshopper@localhost:5433/flowshopper',
  // Dossier des CSV fournis. Par défaut : data/ à la racine du repo.
  dataDir: path.resolve(serverDir, process.env.DATA_DIR ?? '../../data'),
  // Build du front servi par le serveur en production (docker). En dev, Vite sert le front.
  clientDist: path.resolve(serverDir, process.env.CLIENT_DIST ?? '../client/dist'),
  recoApiUrl: process.env.RECO_API_URL ?? 'http://localhost:8000',
  // Au-delà de ce délai, les suggestions ne s'affichent pas et la page continue sans elles
  recoTimeoutMs: Number(process.env.RECO_TIMEOUT_MS ?? 1500),
  // Schémas JSON du contrat (contract/schemas à la racine du repo ; monté dans /contract en docker)
  contractDir: path.resolve(serverDir, process.env.CONTRACT_DIR ?? '../../contract'),
  // Envoi des événements à la reco en tâche de fond : off pour le couper (tests, démo sans reco)
  eventForwarding: process.env.EVENT_FORWARDING !== 'off',
  // Version du texte de consentement affiché au villageois, gardée avec chaque choix (preuve RGPD)
  consentPolicyVersion: process.env.CONSENT_POLICY_VERSION ?? '2026-11-27',
  // Origine du front autorisée en CORS (dev uniquement, ex : http://localhost:5173). Vide = pas de CORS.
  corsOrigin: process.env.CORS_ORIGIN ?? '',
  // Mot de passe commun de l'équipe de Nook (back-office). La force de la connexion n'est pas
  // évaluée par le sujet : un mot de passe par environnement, à changer dans web/.env.
  staffPassword: process.env.STAFF_PASSWORD ?? 'ile-de-nook',
  // Clé des pseudonymes du back-office (issue #32, PRIVACY.md section 4) : sans elle, un pseudonyme ne remonte pas
  // à l'identifiant V-xxxx. Une valeur secrète par environnement, à changer dans web/.env.
  pseudonymSecret: process.env.PSEUDONYM_SECRET ?? 'flowshopper-pseudonymes-dev',
  // Cookie de session réservé au HTTPS : à activer en production, pas en local (http://localhost).
  cookieSecure: process.env.COOKIE_SECURE === 'true',
  // Paiement Stripe en mode test (issue #17, PAYMENT.md). Vides : le paiement répond 503 payment_unavailable.
  stripeSecretKey: process.env.STRIPE_SECRET_KEY ?? '',
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET ?? '',
  // Tests de bout en bout uniquement : faux Stripe local (e2e/fake-stripe.ts). Vide : le vrai Stripe.
  stripeApiUrl: process.env.STRIPE_API_URL ?? '',
  // Adresse du site vue par le navigateur, pour revenir de la page de paiement Stripe
  // (http://localhost:5173 avec Vite en dev, http://localhost:3000 en docker).
  publicUrl: (process.env.PUBLIC_URL ?? 'http://localhost:3000').replace(/\/+$/, ''),
};
