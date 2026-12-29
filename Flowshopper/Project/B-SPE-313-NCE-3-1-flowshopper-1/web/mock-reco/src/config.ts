// Toute la configuration du mock vient des variables d'environnement (CONTRACT.md, section 8).
import path from 'node:path';

export type Mode = 'normal' | 'slow' | 'down';

const modes: Mode[] = ['normal', 'slow', 'down'];

export function readMode(value: string | undefined): Mode {
  return modes.includes(value as Mode) ? (value as Mode) : 'normal';
}

export const config = {
  port: Number(process.env.MOCK_RECO_PORT ?? 8000),
  mode: readMode(process.env.MOCK_RECO_MODE),
  // Délai des réponses en mode slow : au-delà du temps de réponse attendu, pour tester le timeout du site.
  slowDelayMs: Number(process.env.MOCK_RECO_DELAY_MS ?? 3000),
  dataDir: path.resolve(import.meta.dirname, '..', process.env.DATA_DIR ?? '../../data'),
};
