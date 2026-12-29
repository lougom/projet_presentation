import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { getStorageKey, loadSkills, loadTheme, loadStats, getProfileStats } from './skillStorage';
import { SKILL_DATA } from '../constants/gameData';
import { getDefaultStats } from './achievementUtils';
import { calculateMobHealth } from './gameUtils';
import { createMemoryStorage, seededRandom } from '../test/helpers';

// Regression tests: they pin the behaviour of skillStorage.js as it was before the storage was injected.
// localStorage is replaced by an in-memory fake.
let storage;
const install = (initial = {}) => {
    storage = createMemoryStorage(initial);
    vi.stubGlobal('localStorage', storage);
};
beforeEach(() => install());
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const skillIds = SKILL_DATA.map((s) => s.id);

describe('getStorageKey', () => {
    it('has one key per profile', () => {
        expect(getStorageKey(1)).toBe('heroSkills_v23_p1');
        expect(getStorageKey(3)).toBe('heroSkills_v23_p3');
    });
});

describe('loadSkills', () => {
    it('without saved data, builds every skill at level 1 with its own mobs and auras', () => {
        const skills = loadSkills(1);
        expect(Object.keys(skills)).toEqual(skillIds);
        for (const id of skillIds) {
            expect(skills[id]).toMatchObject({
                level: 1, xp: 0, difficulty: 1, earnedBadges: [], lostLevel: false, recoveryDifficulty: null,
                mobHealth: calculateMobHealth(1), mobMaxHealth: calculateMobHealth(1),
            });
            expect(skills[id].currentBoss).toBeTruthy();
            expect(skills[id].currentMiniboss).toBeTruthy();
        }
        expect(skills.reading.readingMob).toBeTruthy();
        expect(skills.reading.readingMobAura).toBeTruthy();
        expect(skills.math.mathMob).toBeTruthy();
        expect(skills.writing.writingMob).toBeTruthy();
        expect(skills.patterns.patternMob).toBeTruthy();
        expect(skills.memory.memoryMob).toBeTruthy();
        expect(skills.memory.readingMob).toBeNull();
        expect(skills.reading.memoryMob).toBeNull();
    });

    it('does not write anything while loading', () => {
        loadSkills(1);
        expect(storage.dump()).toEqual({});
    });

    it('merges saved data over the defaults', () => {
        install({ [getStorageKey(2)]: JSON.stringify({ skills: { reading: { level: 7, xp: 40, difficulty: 2, earnedBadges: [1], mobHealth: 5, mobMaxHealth: 180, readingMob: 'Creeper' } } }) });
        const skills = loadSkills(2);
        expect(skills.reading).toMatchObject({ level: 7, xp: 40, difficulty: 2, earnedBadges: [1], readingMob: 'Creeper' });
        expect(skills.math.level).toBe(1);
    });

    it('accepts saved data without the "skills" wrapper (old format)', () => {
        install({ [getStorageKey(2)]: JSON.stringify({ math: { level: 3 } }) });
        expect(loadSkills(2).math.level).toBe(3);
    });

    it('fills fields missing from old saves (backward compatibility)', () => {
        install({ [getStorageKey(2)]: JSON.stringify({ skills: { reading: { level: 9, difficulty: 3 }, memory: { level: 2 }, math: { level: 4, difficulty: 'x' } } }) });
        const skills = loadSkills(2);
        expect(skills.reading.earnedBadges).toEqual([]);
        // Quirk pinned on purpose: the defaults (difficulty 1) are merged first, so the "mobHealth is missing" branch
        // never runs and an old difficulty-3 save gets the HP of difficulty 1. Not changed by the storage refactoring.
        expect(skills.reading.mobHealth).toBe(calculateMobHealth(1));
        expect(skills.reading.mobMaxHealth).toBe(calculateMobHealth(1));
        expect(skills.reading.lostLevel).toBe(false);
        expect(skills.reading.readingMob).toBeTruthy();
        expect(skills.memory.memoryMob).toBeTruthy();
        expect(skills.math.difficulty).toBe(1);
    });

    it('profile 1 falls back to the legacy key, other profiles do not', () => {
        install({ heroSkills_v23: JSON.stringify({ skills: { reading: { level: 12 } } }) });
        expect(loadSkills(1).reading.level).toBe(12);
        expect(loadSkills(2).reading.level).toBe(1);
    });

    it('the profile key wins over the legacy key', () => {
        install({ heroSkills_v23: JSON.stringify({ reading: { level: 12 } }), [getStorageKey(1)]: JSON.stringify({ reading: { level: 30 } }) });
        expect(loadSkills(1).reading.level).toBe(30);
    });

    it('corrupt saved data gives the defaults and a warning, never an exception', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        install({ [getStorageKey(1)]: '{not json' });
        expect(loadSkills(1).reading.level).toBe(1);
        expect(warn).toHaveBeenCalled();
    });
});

describe('loadTheme', () => {
    it('defaults to minecraft', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        expect(loadTheme(1)).toBe('minecraft');
        expect(warn).toHaveBeenCalled();
    });

    it('returns the saved theme, with the legacy fallback for profile 1', () => {
        install({ [getStorageKey(2)]: JSON.stringify({ theme: 'pokemon' }), heroSkills_v23: JSON.stringify({ theme: 'spy' }) });
        expect(loadTheme(2)).toBe('pokemon');
        expect(loadTheme(1)).toBe('spy');
    });

    it('a save without theme gives minecraft', () => {
        install({ [getStorageKey(2)]: JSON.stringify({ skills: {} }) });
        expect(loadTheme(2)).toBe('minecraft');
    });
});

describe('loadStats', () => {
    it('defaults when nothing is saved or the data is corrupt', () => {
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        expect(loadStats(1)).toEqual(getDefaultStats());
        install({ [getStorageKey(1)]: 'oops' });
        expect(loadStats(1)).toEqual(getDefaultStats());
    });

    it('merges the saved stats with the default ones so every field exists', () => {
        install({ [getStorageKey(2)]: JSON.stringify({ stats: { totalMobsDefeated: 5 } }) });
        expect(loadStats(2)).toEqual({ ...getDefaultStats(), totalMobsDefeated: 5 });
    });
});

describe('getProfileStats', () => {
    it('uses the live skills when given, without reading the storage', () => {
        const spy = vi.spyOn(storage, 'getItem');
        const result = getProfileStats(1, { a: { level: 4 }, b: { level: 9 }, c: null }, 'spy');
        expect(result).toEqual({ totalLevel: 13, highestLevel: 9, skills: { a: { level: 4 }, b: { level: 9 }, c: null }, theme: 'spy' });
        expect(spy).not.toHaveBeenCalled();
    });

    it('reads the saved profile otherwise', () => {
        install({ [getStorageKey(2)]: JSON.stringify({ skills: { a: { level: 2 }, b: { level: 5 } }, theme: 'kpop' }) });
        expect(getProfileStats(2)).toEqual({ totalLevel: 7, highestLevel: 5, skills: { a: { level: 2 }, b: { level: 5 } }, theme: 'kpop' });
    });

    it('returns null when nothing is saved or the data is corrupt', () => {
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        expect(getProfileStats(3)).toBeNull();
        install({ [getStorageKey(3)]: '{' });
        expect(getProfileStats(3)).toBeNull();
    });
});

describe('injected storage and random (no global needed)', () => {
    it('reads from the storage given, not from localStorage', () => {
        const spy = vi.spyOn(storage, 'getItem');
        const mine = createMemoryStorage({ [getStorageKey(2)]: JSON.stringify({ skills: { reading: { level: 21 } }, theme: 'kpop' }) });
        expect(loadSkills(2, { storage: mine }).reading.level).toBe(21);
        expect(loadTheme(2, { storage: mine })).toBe('kpop');
        expect(getProfileStats(2, null, 'minecraft', { storage: mine }).totalLevel).toBeGreaterThan(0);
        expect(spy).not.toHaveBeenCalled();
    });

    it('the same seed gives the same new player', () => {
        const a = loadSkills(1, { storage: createMemoryStorage(), random: seededRandom(3) });
        const b = loadSkills(1, { storage: createMemoryStorage(), random: seededRandom(3) });
        const c = loadSkills(1, { storage: createMemoryStorage(), random: seededRandom(4) });
        expect(a).toEqual(b);
        expect(a).not.toEqual(c);
    });
});
