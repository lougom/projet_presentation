// Front buildé (issue #38) : versions compressées à l'avance (.br, .gz) et cache adapté à chaque fichier.
import express, { type RequestHandler } from 'express';
import { existsSync } from 'node:fs';
import path from 'node:path';

const TYPES: Record<string, string> = {
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

// Les fichiers de assets/ ont une empreinte dans leur nom (index-CGgfPsWu.js) : ils ne changent jamais, gardés un an.
// Le reste (index.html, favicon) est revalidé à chaque visite pour qu'une nouvelle version arrive tout de suite.
function cacheControl(file: string) {
  return file.includes(`${path.sep}assets${path.sep}`) ? 'public, max-age=31536000, immutable' : 'no-cache';
}

// Envoie la version Brotli ou gzip quand le navigateur l'accepte et qu'elle existe
function precompressed(root: string): RequestHandler {
  return (req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    const file = path.join(root, path.normalize(decodeURIComponent(req.path)));
    const type = TYPES[path.extname(file)];
    if (!file.startsWith(root) || !type) return next();
    const accepted = String(req.headers['accept-encoding'] ?? '');
    const encoding = [
      { name: 'br', ext: '.br' },
      { name: 'gzip', ext: '.gz' },
    ].find((e) => accepted.includes(e.name) && existsSync(file + e.ext));
    if (!encoding) return next();
    res.setHeader('Content-Type', type);
    res.setHeader('Content-Encoding', encoding.name);
    res.setHeader('Vary', 'Accept-Encoding');
    res.setHeader('Cache-Control', cacheControl(file));
    res.sendFile(file + encoding.ext);
  };
}

export function serveClient(root: string): RequestHandler[] {
  const html = path.join(root, 'index.html');
  return [
    precompressed(root),
    express.static(root, { index: false, setHeaders: (res, file) => res.setHeader('Cache-Control', cacheControl(file)) }),
    // Routage côté client (React Router) : toute URL hors /api renvoie index.html, compressé si possible
    (req, res, next) => {
      if ((req.method !== 'GET' && req.method !== 'HEAD') || req.path.startsWith('/api/')) return next();
      req.url = '/index.html';
      precompressed(root)(req, res, () => {
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(html);
      });
    },
  ];
}
