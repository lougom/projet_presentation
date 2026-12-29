// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act, cleanup } from '@testing-library/react';
import { useAssetPreload } from './useAssetPreload';
import { preloadAssets } from '../utils/preloader';
import { markStartup } from '../utils/startupMetrics';

// Characterization tests for the loading screen hook (useAssetPreload.js).
// The real preloader is tested in utils/preloader.test.js; here it is replaced by a controllable fake.

vi.mock('../utils/preloader', () => ({ preloadAssets: vi.fn() }));
vi.mock('../utils/startupMetrics', () => ({ markStartup: vi.fn() }));

/** The fake preloader: the test reports progress and decides when loading ends. */
let preload;
beforeEach(() => {
    vi.clearAllMocks();
    preloadAssets.mockImplementation((urls, { onProgress }) => new Promise((resolve) => {
        preload = { urls, onProgress, finish: resolve };
    }));
});
afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

const URLS = ['assets/a.webp', 'assets/b.webp'];

describe('useAssetPreload', () => {
    it('starts at 0 % with the number of assets to load, not ready', () => {
        const { result } = renderHook(() => useAssetPreload(URLS));
        expect(result.current).toEqual({ done: 0, total: 2, percent: 0, ready: false });
        expect(preload.urls).toBe(URLS);
    });

    it('follows the progress, then is ready and records the "assetsLoaded" startup mark', async () => {
        const { result } = renderHook(() => useAssetPreload(URLS));

        act(() => preload.onProgress({ done: 1, total: 2, percent: 50 }));
        expect(result.current).toEqual({ done: 1, total: 2, percent: 50, ready: false });

        await act(async () => preload.finish({ failed: 0, failedUrls: [] }));
        expect(result.current.ready).toBe(true);
        expect(markStartup).toHaveBeenCalledWith('assetsLoaded');
    });

    it('failed assets are logged but never block the game', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const { result } = renderHook(() => useAssetPreload(URLS));

        await act(async () => preload.finish({ failed: 1, failedUrls: ['assets/b.webp'] }));

        expect(result.current.ready).toBe(true);
        expect(warn).toHaveBeenCalledWith('[preload] 1 asset(s) failed to load', ['assets/b.webp']);
    });

    it('once unmounted, late progress and the end of loading are ignored', async () => {
        const { unmount } = renderHook(() => useAssetPreload(URLS));
        unmount();

        await act(async () => {
            preload.onProgress({ done: 2, total: 2, percent: 100 });
            preload.finish({ failed: 0, failedUrls: [] });
        });

        expect(markStartup).not.toHaveBeenCalled();
    });
});
