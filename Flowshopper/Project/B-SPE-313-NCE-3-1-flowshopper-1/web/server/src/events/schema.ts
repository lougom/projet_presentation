// Validation des événements contre le schéma du contrat (contract/schemas/event.schema.json).
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { Ajv2020 } from 'ajv/dist/2020.js';
import addFormatsModule from 'ajv-formats';
import { config } from '../config.ts';

// ajv-formats est publié en CommonJS : selon l'outil, l'export par défaut est enveloppé ou non
const addFormats = ((addFormatsModule as unknown as { default?: unknown }).default ?? addFormatsModule) as (ajv: Ajv2020) => void;

const schema = JSON.parse(readFileSync(path.join(config.contractDir, 'schemas', 'event.schema.json'), 'utf8'));

const ajv = new Ajv2020({ allErrors: false });
addFormats(ajv);
export const validateEvent = ajv.compile(schema);

// Types connus et leur finalité, lus dans le schéma lui-même : une seule source de vérité
export const EVENT_TYPES: string[] = schema.properties.type.enum;

export type Purpose = 'personalization' | 'analytics';

export interface SiteEvent {
  id: string;
  type: string;
  purpose: Purpose;
  occurredAt: string;
  villagerId: string | null;
  sessionId: string;
  simulated: boolean;
  payload: Record<string, unknown>;
}

// Événements créés uniquement par le serveur : refusés s'ils arrivent du navigateur
export const SERVER_ONLY_TYPES = new Set(['order_paid']);
