import { describe, it, expect, vi } from 'vitest';
import {
    collectAssetUrls, computePercent, createProgressTracker, preloadAssets, isImageUrl, isAudioUrl,
} from './preloader';

describe('collectAssetUrls', () => {
    it('finds asset paths in nested objects and arrays, without duplicates', () => {
        const urls = collectAssetUrls(
            { a: 'assets/mobs/zombie.png', b: { c: 'assets/items/axe.webp' } },
            ['assets/mobs/zombie.png', 'assets/sounds/ui/click.mp3'],
        );
        expect(urls).toEqual(['assets/mobs/zombie.png', 'assets/items/axe.webp', 'assets/sounds/ui/click.mp3']);
    });

    it('ignores strings that are not assets, and non-string values', () => {
        const urls = collectAssetUrls({ name: 'Zombie', n: 3, ok: true, none: null, url: 'https://x.com/a.png', txt: 'assets/readme.txt' });
        expect(urls).toEqual([]);
    });

    it('detects image and audio extensions case-insensitively', () => {
        expect(isImageUrl('assets/a.PNG')).toBe(true);
        expect(isImageUrl('assets/a.mp3')).toBe(false);
        expect(isAudioUrl('assets/a.MP3')).toBe(true);
    });
});

describe('computePercent', () => {
    it('rounds and stays between 0 and 100', () => {
        expect(computePercent(0, 4)).toBe(0);
        expect(computePercent(1, 3)).toBe(33);
        expect(computePercent(4, 4)).toBe(100);
        expect(computePercent(9, 4)).toBe(100);
    });

    it('is 100 when there is nothing to load', () => {
        expect(computePercent(0, 0)).toBe(100);
    });
});

describe('createProgressTracker', () => {
    it('counts done and failed assets', () => {
        const t = createProgressTracker(4);
        t.step(true);
        t.step(false);
        expect(t.snapshot()).toEqual({ done: 2, failed: 1, total: 4, percent: 50 });
    });
});

describe('preloadAssets', () => {
    it('loads everything and reports a growing percentage ending at 100', async () => {
        const urls = ['assets/a.png', 'assets/b.png', 'assets/c.png', 'assets/d.png'];
        const percents = [];
        const result = await preloadAssets(urls, {
            loadAsset: async () => true,
            onProgress: (p) => percents.push(p.percent),
        });
        expect(result).toMatchObject({ total: 4, loaded: 4, failed: 0 });
        expect(percents[0]).toBe(0);
        expect(percents.at(-1)).toBe(100);
        expect([...percents].sort((a, b) => a - b)).toEqual(percents);
    });

    it('does not block on a failing or throwing asset', async () => {
        const urls = ['assets/ok.png', 'assets/missing.png', 'assets/boom.png'];
        const loadAsset = vi.fn(async (url) => {
            if (url.includes('boom')) throw new Error('network');
            return !url.includes('missing');
        });
        const result = await preloadAssets(urls, { loadAsset });
        expect(result.loaded).toBe(1);
        expect(result.failed).toBe(2);
        expect(result.failedUrls.sort()).toEqual(['assets/boom.png', 'assets/missing.png']);
    });

    it('never runs more loads at the same time than the concurrency limit', async () => {
        let running = 0;
        let peak = 0;
        const loadAsset = async () => {
            running += 1;
            peak = Math.max(peak, running);
            await new Promise((r) => setTimeout(r, 5));
            running -= 1;
            return true;
        };
        const urls = Array.from({ length: 20 }, (_, i) => `assets/${i}.png`);
        await preloadAssets(urls, { loadAsset, concurrency: 3 });
        expect(peak).toBe(3);
    });

    it('finishes right away with an empty list', async () => {
        const result = await preloadAssets([]);
        expect(result).toMatchObject({ total: 0, loaded: 0, failed: 0 });
    });

    it('measures the duration with the given clock', async () => {
        const times = [1000, 1250];
        const result = await preloadAssets(['assets/a.png'], { loadAsset: async () => true, now: () => times.shift() });
        expect(result.durationMs).toBe(250);
    });
});
