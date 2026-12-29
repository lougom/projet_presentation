// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { useState } from 'react';
import { renderHook, cleanup } from '@testing-library/react';
import { useLoginTracker } from './useLoginTracker';

// Characterization tests: they pin how the days played are recorded today (useLoginTracker.js).
// The clock is frozen with fake timers.

beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-03-10T12:00:00Z'));
});
afterEach(() => {
    cleanup();
    vi.useRealTimers();
});

/** Mounts the hook with the stats in React state, like App.jsx. */
const mount = (initialStats) => {
    const setStatsCalls = vi.fn();
    const hook = renderHook(() => {
        const [stats, setStats] = useState(initialStats);
        useLoginTracker(stats, (update) => { setStatsCalls(); setStats(update); });
        return stats;
    });
    return { hook, setStatsCalls, get stats() { return hook.result.current; } };
};

describe('useLoginTracker', () => {
    it('records today (UTC date) when the game opens', () => {
        const t = mount({ totalDeaths: 2, loginDates: ['2026-03-09'] });
        expect(t.stats).toEqual({ totalDeaths: 2, loginDates: ['2026-03-09', '2026-03-10'] });
    });

    it('creates the list on old saves that have none', () => {
        const t = mount({});
        expect(t.stats.loginDates).toEqual(['2026-03-10']);
    });

    it('does not record the same day twice', () => {
        const t = mount({ loginDates: ['2026-03-10'] });
        expect(t.stats.loginDates).toEqual(['2026-03-10']);
        expect(t.setStatsCalls).not.toHaveBeenCalled();
    });

    it('records only once per launch, even if the game stays open past midnight', () => {
        const t = mount({ loginDates: [] });
        vi.setSystemTime(new Date('2026-03-11T00:30:00Z'));
        t.hook.rerender();

        expect(t.stats.loginDates).toEqual(['2026-03-10']);
        expect(t.setStatsCalls).toHaveBeenCalledTimes(1);
    });
});
