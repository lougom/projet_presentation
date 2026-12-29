import { defineConfig, devices } from '@playwright/test';

// Tests de bout en bout : le serveur Express sert le front buildé et l'API sur le même port,
// comme en production (docker). Base migrée et seedée requise (DATABASE_URL).
// Le site principal parle au mock de la reco ; un second site parle au mock en mode « down »,
// pour vérifier que la boutique continue sans suggestions (issue #14).
const PORT = Number(process.env.E2E_PORT ?? 3100);
const PORT_RECO_DOWN = PORT + 1;
const MOCK_PORT = Number(process.env.E2E_MOCK_PORT ?? 8100);
const MOCK_PORT_DOWN = MOCK_PORT + 1;
const FAKE_STRIPE_PORT = MOCK_PORT + 2;
const DATABASE_URL = process.env.DATABASE_URL ?? '';
// Secret de webhook propre aux tests (issue #17) : les tests signent eux-mêmes les webhooks, sans compte Stripe
export const E2E_WEBHOOK_SECRET = 'whsec_e2e_flowshopper';
// Site qui paie pour de bon, auprès du faux Stripe (issue #13) : le parcours complet jusqu'à la confirmation
export const PAYING_SITE_URL = `http://localhost:${PORT_RECO_DOWN}`;

const mock = (port: number, mode: 'normal' | 'down') => ({
  command: 'node mock-reco/src/index.ts',
  // Port seulement : en mode down, même /health répond 503
  port,
  env: { MOCK_RECO_PORT: String(port), MOCK_RECO_MODE: mode },
  reuseExistingServer: !process.env.CI,
  timeout: 30_000,
});

const fakeStripe = {
  command: 'node e2e/fake-stripe.ts',
  url: `http://localhost:${FAKE_STRIPE_PORT}/health`,
  env: { FAKE_STRIPE_PORT: String(FAKE_STRIPE_PORT), SITE_URL: PAYING_SITE_URL, STRIPE_WEBHOOK_SECRET: E2E_WEBHOOK_SECRET },
  reuseExistingServer: !process.env.CI,
  timeout: 30_000,
};

// Le site principal n'a pas de clé Stripe (« paiement non configuré ») ; le second paie auprès du faux Stripe
const site = (port: number, recoPort: number, stripe: Record<string, string> = {}) => ({
  command: 'node server/src/index.ts',
  url: `http://localhost:${port}/api/health`,
  env: { PORT: String(port), DATABASE_URL, RECO_API_URL: `http://localhost:${recoPort}`, STRIPE_WEBHOOK_SECRET: E2E_WEBHOOK_SECRET, ...stripe },
  reuseExistingServer: !process.env.CI,
  timeout: 30_000,
});

export default defineConfig({
  testDir: './e2e',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
    // Visiteur qui a déjà refusé les statistiques : le bandeau de consentement (#21) ne gêne pas les autres tests.
    // e2e/consentements.spec.ts repart d'un navigateur vierge pour tester le bandeau lui-même.
    storageState: {
      cookies: [{ name: 'fs_consent', value: 'analytics=0', domain: 'localhost', path: '/', expires: -1, httpOnly: false, secure: false, sameSite: 'Lax' }],
      origins: [],
    },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    // Écran de téléphone en portrait (exigé par le sujet)
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: [
    mock(MOCK_PORT, 'normal'),
    mock(MOCK_PORT_DOWN, 'down'),
    site(PORT, MOCK_PORT),
    fakeStripe,
    site(PORT_RECO_DOWN, MOCK_PORT_DOWN, {
      STRIPE_SECRET_KEY: 'sk_test_fake',
      STRIPE_API_URL: `http://localhost:${FAKE_STRIPE_PORT}`,
      PUBLIC_URL: PAYING_SITE_URL,
    }),
  ],
});
