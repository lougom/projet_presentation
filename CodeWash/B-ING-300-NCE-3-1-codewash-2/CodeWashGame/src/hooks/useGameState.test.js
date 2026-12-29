// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act, cleanup } from '@testing-library/react';
import { useGameState } from './useGameState';
import { createInitialSkills, getStorageKey, LEGACY_STORAGE_KEY } from '../utils/skillStorage';
import { KEYS } from '../utils/persistence';
import { getDefaultStats } from '../utils/achievementUtils';
import { calculateMobHealth } from '../utils/gameUtils';
import { SKILL_DATA } from '../constants/gameData';
import { playClick } from '../utils/soundManager';
import { createMemoryStorage, seededRandom } from '../test/helpers';

// Characterization tests: they pin how profiles and saves behave today (useGameState.js, extracted from App.jsx).
// The storage is an in-memory fake, injected the same way App injects the browser's.

vi.mock('../utils/soundManager', () => ({ playClick: vi.fn() }));

beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.spyOn(Math, 'random').mockImplementation(seededRandom(42));
    vi.spyOn(console, 'warn').mockImplementation(() => {}); // loadTheme warns when nothing is saved
});
afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
});

const skillIds = SKILL_DATA.map((s) => s.id);

/** A saved profile as the game writes it: { skills, theme, stats }. */
const savedProfile = ({ mathLevel = 1, theme = 'minecraft', stats = {} } = {}) => {
    const skills = createInitialSkills(seededRandom(3));
    skills.math = { ...skills.math, level: mathLevel, xp: 30 };
    return JSON.stringify({ skills, theme, stats });
};
const readSave = (storage, profileId) => JSON.parse(storage.getItem(getStorageKey(profileId)));

const mount = (initial = {}) => {
    const storage = createMemoryStorage(initial);
    const { result } = renderHook(() => useGameState({ storage }));
    return { storage, get state() { return result.current; } };
};

describe('useGameState: loading', () => {
    it('with nothing saved: profile 1, default names, no parent verified, every skill at level 1', () => {
        const game = mount();

        expect(game.state.currentProfile).toBe(1);
        expect(game.state.profileNames).toEqual({ 1: 'Player 1', 2: 'Player 2', 3: 'Player 3' });
        expect(game.state.parentStatus).toEqual({ 1: false, 2: false, 3: false });
        expect(game.state.activeTheme).toBe('minecraft');
        expect(game.state.stats).toEqual(getDefaultStats());
        expect(Object.keys(game.state.skills)).toEqual(skillIds);
        for (const id of skillIds) expect(game.state.skills[id]).toMatchObject({ level: 1, xp: 0, difficulty: 1 });
    });

    it('writes a first save right away', () => {
        const game = mount();
        expect(game.storage.getItem(KEYS.currentProfile)).toBe('1');
        expect(readSave(game.storage, 1).skills.math.level).toBe(1);
        expect(JSON.parse(game.storage.getItem(KEYS.profileNames))).toEqual(game.state.profileNames);
    });

    it('reloads what was saved: open profile, names, parent status, skills, theme and stats', () => {
        const game = mount({
            [KEYS.currentProfile]: '2',
            [KEYS.profileNames]: JSON.stringify({ 1: 'Ana', 2: 'Bob', 3: 'Cy' }),
            [KEYS.parentStatus]: JSON.stringify({ 1: false, 2: true, 3: false }),
            [getStorageKey(2)]: savedProfile({ mathLevel: 7, theme: 'pokemon', stats: { totalDeaths: 3 } }),
        });

        expect(game.state.currentProfile).toBe(2);
        expect(game.state.profileNames).toEqual({ 1: 'Ana', 2: 'Bob', 3: 'Cy' });
        expect(game.state.parentStatus).toEqual({ 1: false, 2: true, 3: false });
        expect(game.state.skills.math).toMatchObject({ level: 7, xp: 30 });
        expect(game.state.activeTheme).toBe('pokemon');
        expect(game.state.stats).toEqual({ ...getDefaultStats(), totalDeaths: 3 });
    });
});

describe('useGameState: saving', () => {
    it('saves every change of skills, theme and stats into the open profile', () => {
        const game = mount();

        act(() => game.state.setSkills((prev) => ({ ...prev, math: { ...prev.math, level: 9 } })));
        act(() => game.state.setActiveTheme('spy'));
        act(() => game.state.setStats((prev) => ({ ...prev, totalDeaths: 4 })));

        const save = readSave(game.storage, 1);
        expect(save.skills.math.level).toBe(9);
        expect(save.theme).toBe('spy');
        expect(save.stats.totalDeaths).toBe(4);
    });

    it('renaming a profile changes only its name, and saves it', () => {
        const game = mount();
        act(() => game.state.handleRenameProfile(2, 'Bob'));

        expect(game.state.profileNames).toEqual({ 1: 'Player 1', 2: 'Bob', 3: 'Player 3' });
        expect(JSON.parse(game.storage.getItem(KEYS.profileNames))[2]).toBe('Bob');
    });
});

describe('useGameState: switching profile', () => {
    it('loads the skills and theme of the other profile, and plays a click', () => {
        const game = mount({ [getStorageKey(2)]: savedProfile({ mathLevel: 7, theme: 'kpop' }) });

        act(() => game.state.handleSwitchProfile(2));

        expect(game.state.currentProfile).toBe(2);
        expect(game.state.skills.math.level).toBe(7);
        expect(game.state.activeTheme).toBe('kpop');
        expect(playClick).toHaveBeenCalledTimes(1);
        expect(game.storage.getItem(KEYS.currentProfile)).toBe('2');
    });

    it('switching to the profile already open does nothing', () => {
        const game = mount();
        const skills = game.state.skills;

        act(() => game.state.handleSwitchProfile(1));

        expect(game.state.skills).toBe(skills);
        expect(playClick).not.toHaveBeenCalled();
    });

    it('KNOWN ISSUE: the stats are not reloaded, so the stats of the old profile are saved into the new one', () => {
        // Current behaviour, already there in App.jsx before the split. Kept on purpose:
        // fixing it must be a visible change of this test.
        const game = mount({ [getStorageKey(2)]: savedProfile({ stats: { totalDeaths: 1 } }) });
        act(() => game.state.setStats((prev) => ({ ...prev, totalDeaths: 5 })));

        act(() => game.state.handleSwitchProfile(2));

        expect(game.state.stats.totalDeaths).toBe(5);
        expect(readSave(game.storage, 2).stats.totalDeaths).toBe(5); // profile 2 had 1
    });
});

describe('useGameState: parent verification', () => {
    it('verifying the parent of the open profile gives every skill the parent privileges', () => {
        const game = mount();

        act(() => game.state.handleParentVerified(1, true));
        act(() => { vi.runAllTimers(); }); // the hook forces one more render with setTimeout(0)

        expect(game.state.parentStatus[1]).toBe(true);
        for (const id of skillIds) {
            expect(game.state.skills[id]).toMatchObject({
                level: 200, difficulty: 7, earnedBadges: [1, 2, 3, 4, 5, 6, 7, 8],
                mobHealth: calculateMobHealth(7), mobMaxHealth: calculateMobHealth(7),
            });
        }
        expect(readSave(game.storage, 1).skills.math.level).toBe(200);
    });

    it('verifying the parent of another profile only records the status', () => {
        const game = mount();
        act(() => game.state.handleParentVerified(2, true));

        expect(game.state.parentStatus).toEqual({ 1: false, 2: true, 3: false });
        expect(game.state.skills.math.level).toBe(1);
    });

    it('un-verifying only records the status, the skills keep their level', () => {
        const game = mount({ [KEYS.parentStatus]: JSON.stringify({ 1: true, 2: false, 3: false }) });
        act(() => game.state.handleParentVerified(1, false));

        expect(game.state.parentStatus[1]).toBe(false);
        expect(game.state.skills.math.level).toBe(1);
    });
});

describe('useGameState: reset', () => {
    it('forgets the progress of the open profile, un-verifies its parent and gives its name back', () => {
        const game = mount({
            [KEYS.profileNames]: JSON.stringify({ 1: 'Ana', 2: 'Bob', 3: 'Cy' }),
            [KEYS.parentStatus]: JSON.stringify({ 1: true, 2: true, 3: false }),
            [getStorageKey(1)]: savedProfile({ mathLevel: 7 }),
            [getStorageKey(2)]: savedProfile({ mathLevel: 4 }),
            [LEGACY_STORAGE_KEY]: savedProfile({ mathLevel: 2 }),
        });

        act(() => game.state.handleReset());

        // The page reload that follows is not checked: jsdom's location.reload cannot be replaced.
        expect(game.storage.getItem(getStorageKey(1))).toBeNull();
        expect(game.storage.getItem(LEGACY_STORAGE_KEY)).toBeNull();
        expect(JSON.parse(game.storage.getItem(KEYS.parentStatus))).toEqual({ 1: false, 2: true, 3: false });
        expect(JSON.parse(game.storage.getItem(KEYS.profileNames))).toEqual({ 1: 'Player 1', 2: 'Bob', 3: 'Cy' });
        expect(readSave(game.storage, 2).skills.math.level).toBe(4);
    });
});
