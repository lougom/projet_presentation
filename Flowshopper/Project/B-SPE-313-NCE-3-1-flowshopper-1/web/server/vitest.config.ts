import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Les tests d'API partagent une seule base : on les lance l'un après l'autre
    fileParallelism: false,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/index.ts', 'src/recoLatency.ts'], // démarrage du serveur (e2e) ; outil de mesure en ligne de commande
      reporter: ['text', 'json-summary', 'html'],
      // Seuil de l'équipe (TESTING.md) : la CI échoue en dessous, et le merge est bloqué
      thresholds: { lines: 60, statements: 60, functions: 60, branches: 60 },
    },
  },
});
