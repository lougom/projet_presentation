import { existsSync } from 'node:fs';
import express from 'express';
import { loadSession } from './auth.ts';
import { config } from './config.ts';
import { query } from './db.ts';
import { errorHandler, notFound } from './errors.ts';
import { stripeWebhook } from './payments/webhook.ts';
import { serveClient } from './staticFiles.ts';
import { activityRouter } from './routes/activity.ts';
import { adminRouter } from './routes/admin.ts';
import { instrumentationRouter } from './routes/instrumentation.ts';
import { salesRouter } from './routes/sales.ts';
import { dataFlowRouter } from './routes/dataFlow.ts';
import { villagerViewRouter } from './routes/villagerView.ts';
import { metricsRouter } from './routes/metrics.ts';
import { usageRouter } from './routes/usage.ts';
import { authRouter } from './routes/auth.ts';
import { cartRouter } from './routes/cart.ts';
import { checkoutRouter } from './routes/checkout.ts';
import { eventsRouter } from './routes/events.ts';
import { meRouter } from './routes/me.ts';
import { myDataRouter } from './routes/myData.ts';
import { preferencesRouter } from './routes/preferences.ts';
import { productsRouter } from './routes/products.ts';
import { dismissedSuggestionsRouter, recommendationsRouter } from './routes/recommendations.ts';

export function createApp() {
  const app = express();
  // Webhook Stripe (#17) : avant express.json(), la signature se vérifie sur le corps brut
  app.post('/api/payments/webhook', express.raw({ type: 'application/json', limit: '1mb' }), stripeWebhook);
  app.use(express.json({ limit: '100kb' }));

  // En dev, si le front appelle l'API sur une autre origine (VITE_API_URL=http://localhost:3000),
  // le navigateur exige ces en-têtes CORS. Inutile avec le proxy Vite ou en docker (même origine).
  if (config.corsOrigin) {
    app.use((req, res, next) => {
      res.set('Access-Control-Allow-Origin', config.corsOrigin);
      res.set('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
      res.set('Access-Control-Allow-Headers', 'Content-Type');
      res.set('Access-Control-Allow-Credentials', 'true');
      if (req.method === 'OPTIONS') { res.sendStatus(204); return; }
      next();
    });
  }

  const api = express.Router();

  // Utilisé par docker compose (healthcheck) et la CI pour savoir si le serveur est prêt
  api.get('/health', async (_req, res) => {
    try {
      await query('SELECT 1');
      res.json({ status: 'ok', database: 'ok' });
    } catch {
      res.status(503).json({ status: 'degraded', database: 'unreachable' });
    }
  });

  api.use(loadSession);
  api.use('/auth', authRouter);
  api.use('/admin/activity', activityRouter);
  api.use('/admin/usage', usageRouter);
  api.use('/admin/instrumentation', instrumentationRouter);
  api.use('/admin/sales', salesRouter);
  api.use('/admin/data-flow', dataFlowRouter);
  api.use('/admin/villagers', villagerViewRouter);
  api.use('/admin/metrics', metricsRouter);
  api.use('/admin', adminRouter);
  api.use('/checkout', checkoutRouter);
  api.use('/me/cart', cartRouter);
  api.use('/me/preferences', preferencesRouter);
  api.use('/me/data', myDataRouter);
  api.use('/me/dismissed-suggestions', dismissedSuggestionsRouter);
  api.use('/me', meRouter);
  api.use('/events', eventsRouter);
  api.use('/products', productsRouter);
  api.use('/recommendations', recommendationsRouter);

  api.use((req) => {
    throw notFound('route_not_found', `Route ${req.method} ${req.originalUrl} inexistante`);
  });

  app.use('/api', api);

  // En production (docker), le serveur sert aussi le front React buildé.
  if (existsSync(config.clientDist)) {
    app.use(serveClient(config.clientDist));
  }

  app.use(errorHandler);
  return app;
}
