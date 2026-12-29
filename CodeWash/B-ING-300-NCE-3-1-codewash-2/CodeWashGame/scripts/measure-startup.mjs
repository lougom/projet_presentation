#!/usr/bin/env node
/**
 * Measure the start-up time of a built game (dist/) in headless Chromium,
 * with the browser cache disabled and the network throttled through the
 * Chrome DevTools Protocol.
 *
 * The page records its own phases in window.__startupMetrics (src/utils/startupMetrics.js):
 *   scriptStart -> loadingShown -> assetsLoaded -> appMounted   (ms since navigation start)
 * and we add the bytes received over the network.
 *
 * Usage (from the project folder, after `npm run build`):
 *   node scripts/measure-startup.mjs --dist dist --label after --runs 3 --profiles local,50,10,3
 *
 * Profiles: "local" = no throttling, a number = download speed in Mbit/s
 * (latency: 20 ms at 50, 40 ms at 10, 100 ms at 3 and below).
 * Needs Node 22+ (global WebSocket) and a Chromium binary (CHROME env var, default "chromium").
 * Prints a JSON result on the last line prefixed with "RESULT ".
 */
import http from 'node:http';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { extname, join, normalize, resolve } from 'node:path';
import { tmpdir } from 'node:os';

const args = Object.fromEntries(
    process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith('--') ? [...acc, [a.slice(2), all[i + 1]]] : acc), []),
);
const DIST = resolve(args.dist ?? 'dist');
const LABEL = args.label ?? 'run';
const RUNS = Number(args.runs ?? 3);
const PROFILES = (args.profiles ?? 'local,50,10,3').split(',');
const CHROME = process.env.CHROME ?? 'chromium';
const TIMEOUT_MS = 900_000;

const MIME = {
    '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png',
    '.jpg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml',
    '.mp3': 'audio/mpeg', '.json': 'application/json',
};

const startServer = () => new Promise((done) => {
    const server = http.createServer(async (req, res) => {
        const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
        const file = join(DIST, path === '/' ? 'index.html' : path);
        if (!file.startsWith(DIST)) { res.writeHead(403).end(); return; }
        try {
            const body = await readFile(file);
            res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream', 'content-length': body.length });
            res.end(body);
        } catch {
            res.writeHead(404).end();
        }
    });
    server.listen(0, '127.0.0.1', () => done(server));
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const connectCdp = async (port) => {
    let targets;
    for (let i = 0; i < 100; i++) {
        try { targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); if (targets.length) break; } catch { /* not ready */ }
        await sleep(100);
    }
    const page = targets.find((t) => t.type === 'page');
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((r) => ws.addEventListener('open', r, { once: true }));
    let id = 0;
    const pending = new Map();
    const listeners = [];
    ws.addEventListener('message', (e) => {
        const msg = JSON.parse(e.data);
        if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); } else { listeners.forEach((l) => l(msg)); }
    });
    return {
        send: (method, params = {}) => new Promise((resolveMsg) => { const n = ++id; pending.set(n, resolveMsg); ws.send(JSON.stringify({ id: n, method, params })); }),
        on: (l) => listeners.push(l),
        off: (l) => listeners.splice(listeners.indexOf(l), 1),
        close: () => ws.close(),
    };
};

const profileConditions = (p) => {
    if (p === 'local') return null;
    const mbps = Number(p);
    const latency = mbps >= 50 ? 20 : mbps >= 10 ? 40 : 100;
    return { offline: false, latency, downloadThroughput: (mbps * 1_000_000) / 8, uploadThroughput: (mbps * 1_000_000) / 8 };
};

const median = (values) => {
    const s = [...values].sort((a, b) => a - b);
    const m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
};

const measureOnce = async (cdp, url, profile) => {
    await cdp.send('Page.navigate', { url: 'about:blank' });
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    const cond = profileConditions(profile);
    await cdp.send('Network.emulateNetworkConditions', cond ?? { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });

    let bytes = 0;
    const onEvent = (m) => { if (m.method === 'Network.loadingFinished') bytes += m.params.encodedDataLength; };
    cdp.on(onEvent);
    await cdp.send('Page.navigate', { url });

    const started = Date.now();
    let metrics = null;
    while (Date.now() - started < TIMEOUT_MS) {
        const r = await cdp.send('Runtime.evaluate', { expression: 'JSON.stringify(window.__startupMetrics || null)', returnByValue: true });
        const value = r.result?.result?.value;
        metrics = value ? JSON.parse(value) : null;
        if (metrics?.appMounted !== undefined) break;
        await sleep(200);
    }
    cdp.off(onEvent);
    if (!metrics || metrics.appMounted === undefined) throw new Error(`timeout waiting for appMounted (${profile})`);
    return { ...metrics, megabytes: Math.round(bytes / 1e4) / 100 };
};

const main = async () => {
    const server = await startServer();
    const url = `http://127.0.0.1:${server.address().port}/`;
    const profileDir = await mkdtemp(join(tmpdir(), 'measure-startup-'));
    const port = 9300 + Math.floor(Math.random() * 500);
    const chrome = spawn(CHROME, [
        '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profileDir}`,
        '--no-first-run', '--disable-gpu', '--no-sandbox', '--window-size=1920,1080', 'about:blank',
    ], { stdio: 'ignore' });

    const results = {};
    try {
        const cdp = await connectCdp(port);
        for (const profile of PROFILES) {
            const runs = [];
            for (let i = 0; i < RUNS; i++) {
                const run = await measureOnce(cdp, url, profile);
                runs.push(run);
                console.error(`[${LABEL}] ${profile}: run ${i + 1}/${RUNS}`, JSON.stringify(run));
            }
            const keys = ['scriptStart', 'loadingShown', 'assetsLoaded', 'appMounted'];
            results[profile] = Object.fromEntries(keys.map((k) => [k, median(runs.map((r) => r[k]))]));
            results[profile].megabytes = median(runs.map((r) => r.megabytes * 100)) / 100;
            results[profile].runs = runs.length;
        }
        cdp.close();
    } finally {
        chrome.kill('SIGKILL');
        server.close();
        // Chromium may still be writing its cache when it dies: a leftover temp folder is not an error
        await rm(profileDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(() => {});
    }
    console.log(`RESULT ${JSON.stringify({ label: LABEL, results })}`);
};

main().catch((err) => { console.error(err); process.exit(1); });
