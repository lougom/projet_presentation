// Démarre le mock de l'API reco (port MOCK_RECO_PORT, mode normal / slow / down).
import { config } from './config.ts';
import { loadCatalog } from './data.ts';
import { createMockServer } from './server.ts';

const catalog = loadCatalog(config.dataDir);
createMockServer({ catalog, mode: config.mode, slowDelayMs: config.slowDelayMs }).listen(config.port, () => {
  console.log(`mock reco sur http://localhost:${config.port} (mode ${config.mode}, ${catalog.products.size} produits)`);
});
