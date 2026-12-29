/**
 * Randomness port.
 * `Math.random` is only called here (a test checks it, see architecture.test.js).
 * Game logic receives a `random` function (returns a number in [0, 1), like Math.random)
 * as a parameter, so tests can pass a seeded or fixed one and get the same result every time.
 */

/** The real random source, used by default at the edges of the app. */
export const systemRandom = () => Math.random();

/** Integer from 0 to maxExclusive - 1. */
export const randomInt = (random, maxExclusive) => Math.floor(random() * maxExclusive);

/** Integer from min to max, both included. */
export const randomBetween = (random, min, max) => Math.floor(random() * (max - min + 1)) + min;

/** One element of a non-empty array. */
export const pick = (items, random = systemRandom) => items[randomInt(random, items.length)];

/** Shuffled copy of an array (Fisher-Yates: every order is equally likely). */
export const shuffle = (items, random = systemRandom) => {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = randomInt(random, i + 1);
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
};
