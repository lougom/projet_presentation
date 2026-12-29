import { useEffect, useState } from 'react';
import { preloadAssets } from '../utils/preloader';
import { markStartup } from '../utils/startupMetrics';

/**
 * Preloads `urls` once and tells the UI where it is.
 * @returns {{ percent: number, done: number, total: number, ready: boolean }}
 */
export const useAssetPreload = (urls) => {
    const [progress, setProgress] = useState({ done: 0, total: urls.length, percent: 0 });
    const [ready, setReady] = useState(false);

    useEffect(() => {
        let cancelled = false;
        preloadAssets(urls, {
            onProgress: (p) => {
                if (!cancelled) setProgress(p);
            },
        }).then((result) => {
            if (cancelled) return;
            markStartup('assetsLoaded');
            if (result.failed > 0) {
                console.warn(`[preload] ${result.failed} asset(s) failed to load`, result.failedUrls);
            }
            setReady(true);
        });
        return () => {
            cancelled = true;
        };
    }, [urls]);

    return { ...progress, ready };
};
