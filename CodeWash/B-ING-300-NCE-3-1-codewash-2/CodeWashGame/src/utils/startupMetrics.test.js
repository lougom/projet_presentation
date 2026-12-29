import { describe, it, expect, beforeEach } from 'vitest';
import { markStartup, getStartupMetrics, resetStartupMetrics } from './startupMetrics';

describe('startupMetrics', () => {
    beforeEach(() => resetStartupMetrics());

    it('records the time of a phase, rounded to ms', () => {
        expect(markStartup('scriptStart', () => 12.6)).toBe(13);
        expect(getStartupMetrics()).toEqual({ scriptStart: 13 });
    });

    it('keeps the first value when a phase is marked twice (React StrictMode runs effects twice)', () => {
        markStartup('loadingShown', () => 100);
        markStartup('loadingShown', () => 900);
        expect(getStartupMetrics().loadingShown).toBe(100);
    });

    it('returns a copy, so callers cannot change the recorded values', () => {
        markStartup('appMounted', () => 5);
        getStartupMetrics().appMounted = 999;
        expect(getStartupMetrics().appMounted).toBe(5);
    });
});
