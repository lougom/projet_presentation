// Front servi compressé et mis en cache selon le fichier (issue #38). Pas de base requise.
import express from 'express';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { brotliCompressSync, gzipSync } from 'node:zlib';
import { beforeAll, describe, expect, it } from 'vitest';
import { serveClient } from '../src/staticFiles.ts';

let app: express.Express;

beforeAll(() => {
  const dist = mkdtempSync(path.join(tmpdir(), 'dist-'));
  mkdirSync(path.join(dist, 'assets'));
  const js = 'console.log("flowshopper")';
  writeFileSync(path.join(dist, 'assets', 'index-abc123.js'), js);
  writeFileSync(path.join(dist, 'assets', 'index-abc123.js.br'), brotliCompressSync(js));
  writeFileSync(path.join(dist, 'assets', 'index-abc123.js.gz'), gzipSync(js));
  writeFileSync(path.join(dist, 'assets', 'font.woff2'), 'font');
  writeFileSync(path.join(dist, 'index.html'), '<!doctype html><title>Flowshopper</title>');
  writeFileSync(path.join(dist, 'index.html.br'), brotliCompressSync('<!doctype html><title>Flowshopper</title>'));
  app = express();
  app.use(serveClient(dist));
  app.use('/api', (_req, res) => res.status(404).json({ error: 'api' }));
});

describe('front buildé', () => {
  it('envoie la version Brotli quand le navigateur l’accepte, gzip sinon, l’original en dernier recours', async () => {
    const br = await request(app).get('/assets/index-abc123.js').set('Accept-Encoding', 'gzip, br').expect(200);
    expect(br.headers['content-encoding']).toBe('br');
    expect(br.headers['content-type']).toMatch(/^text\/javascript/);
    expect(br.headers.vary).toMatch(/Accept-Encoding/);
    expect(br.text).toBe('console.log("flowshopper")');

    const gz = await request(app).get('/assets/index-abc123.js').set('Accept-Encoding', 'gzip').expect(200);
    expect(gz.headers['content-encoding']).toBe('gzip');

    const plain = await request(app).get('/assets/index-abc123.js').set('Accept-Encoding', 'identity').expect(200);
    expect(plain.headers['content-encoding']).toBeUndefined();
  });

  it('garde un an les fichiers à empreinte, revalide index.html à chaque visite', async () => {
    const asset = await request(app).get('/assets/index-abc123.js').set('Accept-Encoding', 'br');
    expect(asset.headers['cache-control']).toBe('public, max-age=31536000, immutable');
    const font = await request(app).get('/assets/font.woff2');
    expect(font.headers['cache-control']).toBe('public, max-age=31536000, immutable');

    for (const url of ['/', '/catalogue', '/produits/FS-0001']) {
      const page = await request(app).get(url).set('Accept-Encoding', 'br').expect(200);
      expect(page.headers['cache-control']).toBe('no-cache');
      expect(page.headers['content-encoding']).toBe('br');
      expect(page.text).toContain('<title>Flowshopper</title>');
    }
  });

  it('ne sort pas du dossier et laisse passer l’API', async () => {
    const outside = await request(app).get('/assets/..%2F..%2F..%2Fetc%2Fpasswd').set('Accept-Encoding', 'br');
    expect(outside.text).not.toContain('root:');
    await request(app).get('/api/products').expect(404, { error: 'api' });
  });
});
