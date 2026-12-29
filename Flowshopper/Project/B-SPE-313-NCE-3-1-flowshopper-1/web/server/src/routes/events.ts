import express, { Router } from 'express';
import { readCookie } from '../auth.ts';
import { badRequest } from '../errors.ts';
import { ingestEvents } from '../events/ingest.ts';
import { eventsReceived } from '../realtime/notify.ts';

export const eventsRouter = Router();

const MAX_EVENTS = 100;

// POST /api/events { "events": [ … ] } (CONTRACT.md, section 4)
// navigator.sendBeacon peut envoyer le lot en text/plain : on accepte les deux.
eventsRouter.post('/', express.json({ limit: '64kb', type: ['application/json', 'text/plain'] }), async (req, res) => {
  const events = req.body?.events;
  if (!Array.isArray(events) || events.length === 0 || events.length > MAX_EVENTS) {
    throw badRequest('invalid_parameter', `events doit être une liste de 1 à ${MAX_EVENTS} événements`, { parameter: 'events' });
  }
  // Choix du visiteur non connecté, gardé par son navigateur (cookie fs_consent, issue #21) et revérifié ici
  const visitorAnalytics = readCookie(req.headers.cookie, 'fs_consent') === 'analytics=1';
  const { lines, ...result } = await ingestEvents(events, req.auth, { visitorAnalytics });
  // Vue « Flux de données » du back-office en direct (issue #8) : type et statut, aucun villageois
  eventsReceived(lines);
  res.status(202).json(result);
});
