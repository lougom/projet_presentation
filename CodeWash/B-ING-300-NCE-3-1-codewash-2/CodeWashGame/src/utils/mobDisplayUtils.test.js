import { describe, it, expect, vi, afterEach } from 'vitest';
import { getRandomAura, generateMobWithAura, AURA_ADJECTIVES } from './mobDisplayUtils';
import { fixedRandom } from '../test/helpers';

afterEach(() => vi.restoreAllMocks());

describe('mobDisplayUtils with an injected random', () => {
    it('picks the aura given by the random source', () => {
        expect(getRandomAura(() => 0)).toBe('rainbow');
        expect(getRandomAura(() => 0.999)).toBe('nature');
        expect(generateMobWithAura('Creeper', 'x.png', () => 0.2).aura).toBe('frost');
    });
});

describe('mobDisplayUtils', () => {
    it('getRandomAura picks the first aura with 0 and the last with 0.999', () => {
        vi.spyOn(Math, 'random').mockImplementation(fixedRandom(0));
        expect(getRandomAura()).toBe('rainbow');
        vi.spyOn(Math, 'random').mockImplementation(fixedRandom(0.999));
        expect(getRandomAura()).toBe('nature');
    });

    it('generateMobWithAura prefixes the mob name with the aura adjective', () => {
        vi.spyOn(Math, 'random').mockImplementation(fixedRandom(0));
        expect(generateMobWithAura('Zombie', 'assets/mobs/hostile/zombie.png')).toEqual({
            mobName: 'Zombie', mobSrc: 'assets/mobs/hostile/zombie.png', aura: 'rainbow', displayName: `${AURA_ADJECTIVES.rainbow} Zombie`,
        });
    });
});
