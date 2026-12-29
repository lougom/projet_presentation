import { createApp } from './app.ts';
import { config } from './config.ts';
import { pool } from './db.ts';
import { startForwarder } from './events/forwarder.ts';
import { startErasureWorker } from './privacy/erasure.ts';
import { startRetention } from './privacy/retention.ts';
import { startPaymentReconciler } from './payments/orders.ts';
import { paymentsEnabled } from './payments/stripe.ts';
import { attachRealtime } from './realtime/hub.ts';
import { reportOutOfStockAtStartup } from './recoStock.ts';

const server = createApp().listen(config.port, () => {
  console.log(`Flowshopper web sur http://localhost:${config.port}`);
});

// WebSocket /ws sur le même port (issue #8)
const stopRealtime = attachRealtime(server);

// Envoi des événements à la reco en tâche de fond (issue #7)
const stopForwarder = config.eventForwarding ? startForwarder() : () => {};
// Demandes d'effacement à la reco, réessayées jusqu'à confirmation (#29)
const stopErasures = startErasureWorker();
// Durées de conservation : statistiques de plus de 13 mois et sessions expirées supprimées chaque jour
const stopRetention = startRetention();
// Ruptures en cours envoyées à la reco au démarrage (contrat, « Stock en direct »)
if (config.eventForwarding) void reportOutOfStockAtStartup().catch(() => {});

// Commandes dont le webhook Stripe n'est jamais arrivé : vérifiées auprès de Stripe toutes les 10 min (#17)
const stopReconciler = paymentsEnabled() ? startPaymentReconciler() : () => {};

// Arrêt propre (Ctrl+C, docker compose down) : on ferme le serveur puis la base
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    stopForwarder();
    stopErasures();
    stopRetention();
    stopRealtime();
    stopReconciler();
    server.close(() => pool.end().then(() => process.exit(0)));
  });
}
