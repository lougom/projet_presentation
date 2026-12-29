import { describe, it, expect, vi, afterEach } from 'vitest';
import {
    getRandomMob, getRandomFriendlyMob, getRandomMiniboss, getRandomBoss, getEncounterType, getMobForSkill,
    getDifficultyMultiplier, calculateDamage, calculateMobHealth, getExpectedDifficulty,
    calculateXPReward, calculateXPToLevel, getReadingWord, generateMathProblem, getWordForDifficulty, getItemsForLength,
} from './gameUtils';
import {
    HOSTILE_MOBS, FRIENDLY_MOBS, MINIBOSS_MOBS, BOSS_MOBS, CHEST_BLOCKS, SPECIAL_CHESTS,
    READING_WORDS, FUNNY_LONG_WORDS, WRITING_DIFFICULTY_POOLS,
} from '../constants/gameData';
import { seededRandom, fixedRandom, evaluateExpression } from '../test/helpers';

// Regression tests: they pin the behaviour of gameUtils.js as it was before the refactoring.
// The randomness is controlled by replacing Math.random (see also the "injected random" tests below).
const stubRandom = (random) => vi.spyOn(Math, 'random').mockImplementation(random);
afterEach(() => vi.restoreAllMocks());

const hostile = Object.keys(HOSTILE_MOBS);
const friendly = Object.keys(FRIENDLY_MOBS);
const minibosses = Object.keys(MINIBOSS_MOBS);
const bosses = Object.keys(BOSS_MOBS);

describe('random mob selection', () => {
    it('picks the first entry with 0 and the last one with 0.999', () => {
        stubRandom(fixedRandom(0));
        expect(getRandomMob(null)).toBe(hostile[0]);
        expect(getRandomFriendlyMob()).toBe(friendly[0]);
        expect(getRandomMiniboss()).toBe(minibosses[0]);
        expect(getRandomBoss()).toBe(bosses[0]);
        stubRandom(fixedRandom(0.999));
        expect(getRandomMob(null)).toBe(hostile.at(-1));
        expect(getRandomFriendlyMob()).toBe(friendly.at(-1));
        expect(getRandomMiniboss()).toBe(minibosses.at(-1));
        expect(getRandomBoss()).toBe(bosses.at(-1));
    });

    it('never returns the excluded mob', () => {
        stubRandom(seededRandom(7));
        for (let i = 0; i < 100; i++) expect(getRandomMob(hostile[0])).not.toBe(hostile[0]);
    });
});

describe('getEncounterType (level cycle of 20)', () => {
    it.each([
        [1, 'hostile'], [9, 'hostile'], [10, 'miniboss'], [11, 'hostile'], [19, 'hostile'],
        [20, 'boss'], [21, 'hostile'], [30, 'miniboss'], [40, 'boss'],
    ])('level %i is %s', (level, expected) => {
        expect(getEncounterType(level)).toBe(expected);
    });
});

describe('getMobForSkill', () => {
    const standardChests = Object.keys(CHEST_BLOCKS).filter((k) => !SPECIAL_CHESTS.includes(k));

    it('cleaning: Ender Chest every 20 levels, Shulker Box every 5, otherwise a standard chest in rotation', () => {
        const cleaning = { id: 'cleaning' };
        expect(getMobForSkill(cleaning, { level: 20 })).toBe('Ender Chest');
        expect(getMobForSkill(cleaning, { level: 5 })).toBe('Shulker Box');
        expect(getMobForSkill(cleaning, { level: 1 })).toBe(standardChests[0]);
        expect(getMobForSkill(cleaning, { level: 2 })).toBe(standardChests[1 % standardChests.length]);
    });

    it('memory: keeps the stored mob, otherwise draws a friendly mob', () => {
        stubRandom(fixedRandom(0));
        expect(getMobForSkill({ id: 'memory' }, { level: 1, memoryMob: 'Cow' })).toBe('Cow');
        expect(getMobForSkill({ id: 'memory' }, { level: 1 })).toBe(friendly[0]);
    });

    it('boss and miniboss levels: keep the stored one, otherwise draw one', () => {
        stubRandom(fixedRandom(0));
        expect(getMobForSkill({ id: 'reading' }, { level: 20, currentBoss: 'Warden' })).toBe('Warden');
        expect(getMobForSkill({ id: 'reading' }, { level: 20 })).toBe(bosses[0]);
        expect(getMobForSkill({ id: 'math' }, { level: 10, currentMiniboss: 'Ravager' })).toBe('Ravager');
        expect(getMobForSkill({ id: 'math' }, { level: 10 })).toBe(minibosses[0]);
    });

    it('combat skills: keep their own stored mob, otherwise draw a hostile mob', () => {
        stubRandom(fixedRandom(0));
        const stored = { level: 3, readingMob: 'A', mathMob: 'B', writingMob: 'C', patternMob: 'D' };
        expect(getMobForSkill({ id: 'reading' }, stored)).toBe('A');
        expect(getMobForSkill({ id: 'math' }, stored)).toBe('B');
        expect(getMobForSkill({ id: 'writing' }, stored)).toBe('C');
        expect(getMobForSkill({ id: 'patterns' }, stored)).toBe('D');
        expect(getMobForSkill({ id: 'reading' }, { level: 3 })).toBe(hostile[0]);
    });

    it('unknown skill: keeps a valid current mob, replaces an invalid one', () => {
        stubRandom(fixedRandom(0));
        expect(getMobForSkill({ id: 'other' }, { level: 3, currentMob: hostile[2] })).toBe(hostile[2]);
        expect(getMobForSkill({ id: 'other' }, { level: 3, currentMob: 'Not a mob' })).toBe(hostile[0]);
    });
});

describe('RPG progression (pure formulas)', () => {
    it('difficulty multiplier is 3^(difficulty - 1)', () => {
        expect([1, 2, 3, 4].map(getDifficultyMultiplier)).toEqual([1, 3, 9, 27]);
    });

    it('damage and mob health: 5 hits to kill at any level', () => {
        for (const d of [1, 2, 5]) {
            expect(calculateMobHealth(d) / calculateDamage(99, d)).toBe(5);
        }
        expect(calculateDamage(1, 1)).toBe(12);
        expect(calculateMobHealth(2)).toBe(180);
    });

    it('expected difficulty unlocks every 20 levels and is capped at 7', () => {
        expect([1, 20, 21, 40, 41, 120, 121, 500].map(getExpectedDifficulty)).toEqual([1, 1, 2, 2, 3, 6, 7, 7]);
    });

    it('XP reward without a level uses the base reward', () => {
        expect(calculateXPReward(1)).toBe(100);
        expect(calculateXPReward(3)).toBe(900);
    });

    it('XP reward with a level: full at or above the expected difficulty, reduced below', () => {
        expect(calculateXPReward(1, 1)).toBe(100);
        expect(calculateXPReward(2, 1)).toBe(300);
        expect(calculateXPReward(1, 21)).toBe(Math.floor(Math.floor(100 * 1.035 ** 20) * 0.3));
        expect(calculateXPReward(1, 21)).toBeLessThan(calculateXPReward(2, 21));
    });

    it('XP to level equals the reward of a kill at the expected difficulty ("1 kill = 1 level")', () => {
        for (const level of [1, 10, 25, 61, 130]) {
            const d = getExpectedDifficulty(level);
            expect(calculateXPToLevel(d, level)).toBe(calculateXPReward(d, level));
        }
        expect(calculateXPToLevel(2)).toBe(300);
    });
});

describe('getReadingWord', () => {
    it('difficulty 7 picks a funny long word', () => {
        stubRandom(fixedRandom(0));
        expect(getReadingWord(7)).toBe(FUNNY_LONG_WORDS[0]);
    });

    it.each([[1, 3], [2, 4], [3, 5], [4, 6], [5, 7], [6, 8]])('difficulty %i gives a word of %i letters (or more for the 8-letter list)', (difficulty, length) => {
        stubRandom(seededRandom(3));
        for (let i = 0; i < 30; i++) {
            const word = getReadingWord(difficulty);
            expect(READING_WORDS[length]).toContain(word);
        }
    });

    it('an unknown difficulty falls back to difficulty 1', () => {
        stubRandom(fixedRandom(0));
        expect(getReadingWord(99)).toBe(READING_WORDS[3][0]);
    });
});

describe('generateMathProblem', () => {
    it('gives a correct answer for every difficulty (1000 seeded problems each)', () => {
        for (let difficulty = 1; difficulty <= 7; difficulty++) {
            stubRandom(seededRandom(difficulty));
            for (let i = 0; i < 1000; i++) {
                const { question, answer } = generateMathProblem(difficulty);
                expect(evaluateExpression(question), `${question} (difficulty ${difficulty})`).toBe(Number(answer));
            }
        }
    });

    it('division is exact and every standard question has the "a op b = ?" shape', () => {
        stubRandom(seededRandom(11));
        for (let i = 0; i < 500; i++) {
            const { question, answer } = generateMathProblem(5);
            expect(Number.isInteger(Number(answer))).toBe(true);
            expect(question).toMatch(/^\d+ [+\-×÷] \d+ = \?$/);
        }
    });

    // Bug found by the regression tests and fixed afterwards: with a = 0 the code drew b = 1 and asked "0 - 1 = ?" (answer -1).
    it('subtraction never gives a negative result (fixed bug: "0 - 1")', () => {
        stubRandom(seededRandom(11));
        for (let i = 0; i < 2000; i++) {
            expect(Number(generateMathProblem(5).answer)).toBeGreaterThanOrEqual(0);
        }
    });

    it('flags the order-of-operations and nightmare problems', () => {
        stubRandom(fixedRandom(0));
        expect(generateMathProblem(6)).toMatchObject({ type: 'math', isPemdas: true });
        expect(generateMathProblem(7)).toMatchObject({ type: 'math', isNightmare: true });
        expect(generateMathProblem(1)).toEqual({ type: 'math', question: '0 + 0 = ?', answer: '0' });
    });
});

describe('writing items', () => {
    it('getWordForDifficulty returns an upper-case word taken from the right pool', () => {
        stubRandom(fixedRandom(0));
        const first = WRITING_DIFFICULTY_POOLS[1][0];
        expect(getWordForDifficulty(1)).toEqual({ word: first.word.toUpperCase(), displayName: first.displayName, image: first.imagePath });
        const expert = WRITING_DIFFICULTY_POOLS[5][0];
        expect(getWordForDifficulty(7).word).toBe(expert.word.toUpperCase());
    });

    it('getItemsForLength returns a single item of the requested length when one exists', () => {
        stubRandom(seededRandom(5));
        for (const length of [3, 4, 5, 6, 7, 8]) {
            const result = getItemsForLength(length);
            expect(result.combinedAnswer).toHaveLength(length);
            expect(result.images.length).toBeGreaterThan(0);
        }
    });
});

describe('injected random (no need to touch Math.random)', () => {
    it('the same seed gives the same mobs, problems and words', () => {
        const run = (seed) => {
            const r = seededRandom(seed);
            return [getRandomMob(null, r), getRandomBoss(r), generateMathProblem(4, r), getReadingWord(3, r), getWordForDifficulty(2, r)];
        };
        expect(run(5)).toEqual(run(5));
        expect(run(5)).not.toEqual(run(6));
    });

    it('a fixed random chooses exactly the first or last entry', () => {
        expect(getRandomMob(null, () => 0)).toBe(hostile[0]);
        expect(getRandomMob(null, () => 0.999)).toBe(hostile.at(-1));
        expect(getReadingWord(7, () => 0)).toBe(FUNNY_LONG_WORDS[0]);
    });

    it('getMobForSkill passes the random source down', () => {
        expect(getMobForSkill({ id: 'reading' }, { level: 3 }, () => 0)).toBe(hostile[0]);
        expect(getMobForSkill({ id: 'reading' }, { level: 20 }, () => 0.999)).toBe(bosses.at(-1));
    });

    it('does not call Math.random when a random source is given', () => {
        const spy = vi.spyOn(Math, 'random');
        generateMathProblem(5, seededRandom(1));
        getMobForSkill({ id: 'memory' }, { level: 1 }, seededRandom(1));
        expect(spy).not.toHaveBeenCalled();
    });

    it('generateMathProblem 0 - x: the first number 0 gives 0 - 0, not 0 - 1', () => {
        // random = 0 picks '-' is not guaranteed at difficulty 3, so build the sequence: operation index 1 ('-'), a = 0
        const problem = generateMathProblem(3, fixedRandom(0.99, 0, 0));
        expect(problem.question).toBe('0 - 0 = ?');
        expect(problem.answer).toBe('0');
    });
});
