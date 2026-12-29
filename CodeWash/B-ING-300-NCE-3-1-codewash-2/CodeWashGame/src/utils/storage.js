/**
 * Storage port.
 * `localStorage` is only touched here (a test checks it, see architecture.test.js).
 *
 * Contract: a storage is any object with
 *   getItem(key)        -> string, or null when the key does not exist
 *   setItem(key, value) -> void  (value is stored as a string)
 *   removeItem(key)     -> void
 * i.e. the same three methods as the browser's Web Storage, so tests can pass a plain in-memory fake.
 * A storage never throws: if the browser refuses (private mode, quota exceeded, no localStorage),
 * reads give null and writes are ignored, the game keeps running without saving.
 */

const safely = (action, fallback) => {
    try {
        return action();
    } catch (error) {
        console.warn('[storage] unavailable:', error?.message ?? error);
        return fallback;
    }
};

/** The real storage, used by default at the edges of the app. */
export const systemStorage = {
    getItem: (key) => safely(() => globalThis.localStorage.getItem(key), null),
    setItem: (key, value) => safely(() => globalThis.localStorage.setItem(key, value), undefined),
    removeItem: (key) => safely(() => globalThis.localStorage.removeItem(key), undefined),
};

/** Read a JSON value. Missing key or invalid JSON gives `fallback`. */
export const readJSON = (storage, key, fallback = null) => {
    const raw = storage.getItem(key);
    if (raw === null || raw === undefined) return fallback;
    try {
        return JSON.parse(raw);
    } catch (error) {
        console.warn(`[storage] invalid JSON for "${key}":`, error.message);
        return fallback;
    }
};

/** Write a JSON value. */
export const writeJSON = (storage, key, value) => storage.setItem(key, JSON.stringify(value));
