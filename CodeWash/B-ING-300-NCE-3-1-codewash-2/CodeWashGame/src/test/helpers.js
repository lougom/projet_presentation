// Helpers shared by the unit tests.

/** Small seeded generator (mulberry32): same seed, same sequence, values in [0, 1). */
export const seededRandom = (seed = 1) => () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** A "random" that returns the given values one after the other, then repeats the last one. */
export const fixedRandom = (...values) => {
    let i = 0;
    return () => values[Math.min(i++, values.length - 1)];
};

/** Evaluate a game expression such as "(2 + 3) × 4 = ?" the way a player would. */
export const evaluateExpression = (question) => {
    const js = question.replace(' = ?', '').replace(/×/g, '*').replace(/÷/g, '/');
    // The expression comes from our own data, never from the user.
    return new Function(`return (${js});`)();
};

/** In-memory storage with the same methods as the browser's localStorage (getItem, setItem, removeItem). */
export const createMemoryStorage = (initial = {}) => {
    const data = new Map(Object.entries(initial).map(([k, v]) => [k, String(v)]));
    return {
        getItem: (key) => (data.has(key) ? data.get(key) : null),
        setItem: (key, value) => { data.set(key, String(value)); },
        removeItem: (key) => { data.delete(key); },
        dump: () => Object.fromEntries(data),
    };
};

/**
 * A fake audio element: records what the game does with it.
 * `instances` lists every audio created, in order.
 * Pass it as `createAudio` (injection) or stub the global `Audio` with the class it returns.
 */
export const createFakeAudio = ({ playRejects = false } = {}) => {
    const instances = [];
    class FakeAudio {
        constructor(src) {
            this.src = src;
            this.volume = 1;
            this.playCalls = 0;
            this.paused = true;
            this.listeners = {};
            instances.push(this);
        }
        play() {
            this.playCalls += 1;
            this.paused = false;
            return playRejects ? Promise.reject(new Error('blocked')) : Promise.resolve();
        }
        pause() { this.paused = true; }
        addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
        emit(type) { (this.listeners[type] || []).forEach((fn) => fn()); }
    }
    return { FakeAudio, instances, createAudio: (src) => new FakeAudio(src) };
};
