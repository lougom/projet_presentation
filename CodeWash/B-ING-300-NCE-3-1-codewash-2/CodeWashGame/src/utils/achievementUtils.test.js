import { describe, it, expect, vi, afterEach } from 'vitest';
import { recordLoginDate, getDefaultStats } from './achievementUtils';

afterEach(() => vi.useRealTimers());

describe('recordLoginDate (the clock is replaced by fake timers)', () => {
    it('adds today once, in YYYY-MM-DD format', () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date('2026-03-15T10:00:00Z'));
        const once = recordLoginDate(['2026-03-14']);
        expect(once).toEqual(['2026-03-14', '2026-03-15']);
        expect(recordLoginDate(once)).toBe(once);
    });

    it('does not mutate the list it receives', () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date('2026-03-15T10:00:00Z'));
        const dates = ['2026-03-14'];
        recordLoginDate(dates);
        expect(dates).toEqual(['2026-03-14']);
    });
});

describe('recordLoginDate with an injected clock', () => {
    it('uses the given date and does not need fake timers', () => {
        const now = () => new Date('2030-01-02T08:00:00Z');
        expect(recordLoginDate([], now)).toEqual(['2030-01-02']);
        expect(recordLoginDate(['2030-01-02'], now)).toEqual(['2030-01-02']);
    });
});

describe('getDefaultStats', () => {
    it('starts every counter at zero and every list empty', () => {
        const stats = getDefaultStats();
        expect(stats.totalMobsDefeated).toBe(0);
        expect(stats.loginDates).toEqual([]);
        expect(stats.achievementsUnlocked).toEqual([]);
    });
});
