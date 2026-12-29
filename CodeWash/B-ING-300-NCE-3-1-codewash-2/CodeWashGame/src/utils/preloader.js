/**
 * Asset preloader.
 * Pure helpers (no React) so they can be unit tested:
 *  - collectAssetUrls: find every preloadable asset path inside constant objects
 *  - createProgressTracker: counts finished assets and gives a 0-100 percentage
 *  - preloadAssets: loads a list of URLs with limited concurrency and reports progress
 */

const IMAGE_EXT = /\.(png|jpe?g|webp|gif|svg)$/i;
const AUDIO_EXT = /\.(mp3|ogg|wav)$/i;

export const isImageUrl = (url) => IMAGE_EXT.test(url);
export const isAudioUrl = (url) => AUDIO_EXT.test(url);

/**
 * Walk any value (object, array, string) and collect the asset paths it contains.
 * Only strings that start with "assets/" and end with a known extension are kept.
 * The result has no duplicates and keeps the order of discovery.
 */
export const collectAssetUrls = (...sources) => {
    const found = new Set();
    const visit = (value) => {
        if (typeof value === 'string') {
            if (value.startsWith('assets/') && (isImageUrl(value) || isAudioUrl(value))) {
                found.add(value);
            }
        } else if (Array.isArray(value)) {
            value.forEach(visit);
        } else if (value && typeof value === 'object') {
            Object.values(value).forEach(visit);
        }
    };
    sources.forEach(visit);
    return [...found];
};

/** Percentage helper: always an integer between 0 and 100, 100 when there is nothing to load. */
export const computePercent = (done, total) => {
    if (!total || total <= 0) return 100;
    return Math.min(100, Math.max(0, Math.round((done / total) * 100)));
};

/** Counts finished assets (loaded or failed) and exposes the percentage. */
export const createProgressTracker = (total) => {
    let done = 0;
    let failed = 0;
    return {
        step(ok = true) {
            done += 1;
            if (!ok) failed += 1;
            return this.snapshot();
        },
        snapshot() {
            return { done, failed, total, percent: computePercent(done, total) };
        },
    };
};

/** Default loader: images through an Image element (also decodes), audio through fetch (fills the HTTP cache). */
export const defaultLoadAsset = (url) =>
    new Promise((resolve) => {
        if (isAudioUrl(url)) {
            fetch(url).then((r) => resolve(r.ok), () => resolve(false));
            return;
        }
        const img = new Image();
        img.onload = () => resolve(true);
        img.onerror = () => resolve(false);
        img.src = url;
    });

/**
 * Load every URL, at most `concurrency` at the same time.
 * A failing asset never blocks the game: it is counted as failed and loading goes on
 * (the game already has fallbacks such as SafeImage).
 *
 * @param {string[]} urls
 * @param {{ onProgress?: Function, concurrency?: number, loadAsset?: Function, now?: Function }} options
 * @returns {Promise<{ total: number, loaded: number, failed: number, failedUrls: string[], durationMs: number }>}
 */
export const preloadAssets = async (urls, options = {}) => {
    const { onProgress, concurrency = 6, loadAsset = defaultLoadAsset, now = () => performance.now() } = options;
    const startedAt = now();
    const tracker = createProgressTracker(urls.length);
    const failedUrls = [];
    let cursor = 0;

    onProgress?.(tracker.snapshot());

    const worker = async () => {
        while (cursor < urls.length) {
            const url = urls[cursor++];
            let ok = false;
            try {
                ok = await loadAsset(url);
            } catch {
                ok = false;
            }
            if (!ok) failedUrls.push(url);
            // step() must run even without a callback: optional call would skip evaluating its argument
            const snapshot = tracker.step(ok);
            onProgress?.(snapshot);
        }
    };

    const workers = Array.from({ length: Math.max(1, Math.min(concurrency, urls.length)) }, worker);
    await Promise.all(workers);

    const { done, failed } = tracker.snapshot();
    return {
        total: urls.length,
        loaded: done - failed,
        failed,
        failedUrls,
        durationMs: Math.round(now() - startedAt),
    };
};
