import { describe, it, expect } from 'vitest';
import { randomInt, randomBetween, pick, shuffle, systemRandom } from './random';
import { fixedRandom, seededRandom } from '../test/helpers';

describe('random port', () => {
    it('randomInt covers 0 to max - 1', () => {
        expect(randomInt(fixedRandom(0), 5)).toBe(0);
        expect(randomInt(fixedRandom(0.999), 5)).toBe(4);
    });

    it('randomBetween includes both bounds', () => {
        expect(randomBetween(fixedRandom(0), 3, 7)).toBe(3);
        expect(randomBetween(fixedRandom(0.999), 3, 7)).toBe(7);
    });

    it('pick takes the element chosen by the injected random', () => {
        expect(pick(['a', 'b', 'c'], fixedRandom(0.5))).toBe('b');
    });

    it('shuffle returns a permutation and leaves the input untouched', () => {
        const input = [1, 2, 3, 4, 5, 6];
        const out = shuffle(input, seededRandom(42));
        expect([...out].sort()).toEqual(input);
        expect(input).toEqual([1, 2, 3, 4, 5, 6]);
    });

    it('shuffle is repeatable with the same seed and varies with another one', () => {
        const input = [1, 2, 3, 4, 5, 6, 7, 8];
        expect(shuffle(input, seededRandom(1))).toEqual(shuffle(input, seededRandom(1)));
        expect(shuffle(input, seededRandom(1))).not.toEqual(shuffle(input, seededRandom(2)));
    });

    it('shuffle gives every position to every element (not the biased sort(() => random - 0.5))', () => {
        const random = seededRandom(9);
        const firstCounts = [0, 0, 0];
        for (let i = 0; i < 3000; i++) firstCounts[shuffle([0, 1, 2], random)[0]]++;
        firstCounts.forEach((c) => expect(c).toBeGreaterThan(850));
    });

    it('systemRandom is a real random source in [0, 1)', () => {
        const v = systemRandom();
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThan(1);
    });
});
