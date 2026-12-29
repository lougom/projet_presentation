// Temps réel (issue #8, CONTRACT.md section 7) : une connexion WebSocket par onglet sur /ws,
// abonnement à des canaux, un numéro seq croissant par canal pour repérer un message manqué.
// Choix et limites : web/ARCHITECTURE.md, « Temps réel ».
import type { IncomingMessage, Server } from 'node:http';
import type { Duplex } from 'node:stream';
import { WebSocket, WebSocketServer } from 'ws';
import { authFromCookieHeader, type Auth } from '../auth.ts';
import { config } from '../config.ts';

export const CHANNELS = ['stock', 'orders', 'suggestions', 'backoffice.sales', 'backoffice.stock', 'backoffice.events'] as const;
export type Channel = (typeof CHANNELS)[number];

// Canaux propres à un villageois : chacun ne reçoit que ses messages
const PRIVATE: ReadonlySet<Channel> = new Set(['orders', 'suggestions']);

// Qui peut s'abonner à quoi (tableau « Canaux » du contrat)
function canSubscribe(auth: Auth | undefined, channel: Channel): boolean {
  switch (channel) {
    case 'stock': return true;
    case 'orders':
    case 'suggestions': return auth?.kind === 'villager';
    case 'backoffice.sales':
    case 'backoffice.stock': return auth?.kind === 'staff';
    case 'backoffice.events': return auth?.kind === 'staff' && auth.role === 'manager';
  }
}

const PING_INTERVAL_MS = 25_000;
const MAX_MESSAGE_BYTES = 4096; // un abonnement tient en quelques dizaines d'octets

interface Client {
  socket: WebSocket;
  auth: Auth | undefined;
  channels: Set<Channel>;
  alive: boolean;
}

const clients = new Set<Client>();
// Dernier seq envoyé, par canal (et par villageois pour les canaux privés : "orders:V-0042")
const seqs = new Map<string, number>();

const seqKey = (channel: Channel, villagerId?: string) => (PRIVATE.has(channel) ? `${channel}:${villagerId}` : channel);
const villagerOf = (auth: Auth | undefined) => (auth?.kind === 'villager' ? auth.villagerId : undefined);

function send(client: Client, type: string, channel: string, seq: number, data: object) {
  if (client.socket.readyState !== WebSocket.OPEN) return;
  client.socket.send(JSON.stringify({ type, channel, seq, sentAt: new Date().toISOString(), data }));
}

/**
 * Envoie un message à tous les abonnés d'un canal.
 * Pour orders et suggestions, `villagerId` est obligatoire : seul ce villageois le reçoit.
 */
export function publish(channel: Channel, type: string, data: object, opts: { villagerId?: string } = {}) {
  if (PRIVATE.has(channel) && !opts.villagerId) throw new Error(`Canal ${channel} : villagerId obligatoire`);
  const key = seqKey(channel, opts.villagerId);
  const seq = (seqs.get(key) ?? 0) + 1;
  seqs.set(key, seq);
  for (const client of clients) {
    if (!client.channels.has(channel)) continue;
    if (PRIVATE.has(channel) && villagerOf(client.auth) !== opts.villagerId) continue;
    send(client, type, channel, seq, data);
  }
}

function handleMessage(client: Client, raw: string) {
  let msg: { type?: unknown; channels?: unknown };
  try { msg = JSON.parse(raw); } catch { msg = {}; }
  const valid = (msg.type === 'subscribe' || msg.type === 'unsubscribe')
    && Array.isArray(msg.channels) && msg.channels.every((c) => typeof c === 'string');
  if (!valid) {
    send(client, 'error', '', 0, { code: 'invalid_message', message: 'Attendu : { "type": "subscribe" | "unsubscribe", "channels": [...] }' });
    return;
  }
  const accepted: Channel[] = [];
  for (const name of new Set(msg.channels as string[])) {
    const channel = name as Channel;
    if (msg.type === 'unsubscribe') {
      client.channels.delete(channel);
      if (CHANNELS.includes(channel)) accepted.push(channel);
    } else if (CHANNELS.includes(channel) && canSubscribe(client.auth, channel)) {
      client.channels.add(channel);
      accepted.push(channel);
    } else {
      // Canal inconnu ou non autorisé : même réponse, on ne dit pas lesquels existent
      send(client, 'error', name.slice(0, 64), 0, { code: 'forbidden_channel', channel: name.slice(0, 64) });
    }
  }
  // Le seq courant de chaque canal accepté sert de point de départ au navigateur pour repérer un saut
  const seq = Object.fromEntries(accepted.map((c) => [c, seqs.get(seqKey(c, villagerOf(client.auth))) ?? 0]));
  send(client, msg.type === 'subscribe' ? 'subscribed' : 'unsubscribed', '', 0, { channels: accepted, seq });
}

// Protection contre le détournement de WebSocket entre sites (CSWSH) : le navigateur envoie le cookie
// même depuis un autre site, donc on vérifie que la page vient bien de chez nous.
function originAllowed(req: IncomingMessage): boolean {
  const origin = req.headers.origin;
  if (!origin) return true; // pas un navigateur (tests, outils) : aucun cookie de victime en jeu
  if (config.corsOrigin && origin === config.corsOrigin) return true;
  try { return new URL(origin).host === req.headers.host; } catch { return false; }
}

function reject(socket: Duplex, status: number, reason: string) {
  socket.end(`HTTP/1.1 ${status} ${reason}\r\nConnection: close\r\n\r\n`);
}

/** Branche le temps réel sur le serveur HTTP. Renvoie la fonction d'arrêt. */
export function attachRealtime(server: Server) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: MAX_MESSAGE_BYTES });

  server.on('upgrade', (req, socket, head) => {
    const { pathname } = new URL(req.url ?? '/', 'http://localhost');
    if (pathname !== '/ws') return reject(socket, 404, 'Not Found');
    if (!originAllowed(req)) return reject(socket, 403, 'Forbidden');
    authFromCookieHeader(req.headers.cookie)
      .then((auth) => wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, auth)))
      .catch(() => reject(socket, 503, 'Service Unavailable'));
  });

  wss.on('connection', (socket: WebSocket, auth: Auth | undefined) => {
    const client: Client = { socket, auth, channels: new Set(), alive: true };
    clients.add(client);
    socket.on('pong', () => { client.alive = true; });
    socket.on('message', (data, isBinary) => {
      if (!isBinary) handleMessage(client, data.toString());
    });
    socket.on('close', () => clients.delete(client));
    socket.on('error', () => socket.terminate());
  });

  // Ping toutes les 25 s ; une connexion qui n'a pas répondu au précédent est fermée
  const heartbeat = setInterval(() => {
    for (const client of clients) {
      if (!client.alive) { client.socket.terminate(); continue; }
      client.alive = false;
      client.socket.ping();
    }
  }, PING_INTERVAL_MS);
  heartbeat.unref();

  return () => {
    clearInterval(heartbeat);
    for (const client of clients) client.socket.close(1001, 'server_shutdown');
    wss.close();
  };
}

/** Ferme les connexions d'une session (déconnexion) : le navigateur se reconnecte en visiteur. */
export function disconnectSession(sessionId: string) {
  for (const client of clients) {
    if (client.auth?.sessionId === sessionId) client.socket.close(4001, 'signed_out');
  }
}
