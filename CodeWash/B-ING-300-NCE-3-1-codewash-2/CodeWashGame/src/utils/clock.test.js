import { describe, it, expect } from 'vitest';
import { todayISO, systemClock, systemNowMs } from './clock';

describe('clock port', () => {
    it('todayISO formats the injected date as YYYY-MM-DD', () => {
        expect(todayISO(() => new Date('2026-12-31T23:59:59Z'))).toBe('2026-12-31');
        expect(todayISO(() => new Date('2027-01-01T00:00:00Z'))).toBe('2027-01-01');
    });

    it('the system clock returns the real time', () => {
        expect(systemClock()).toBeInstanceOf(Date);
        expect(Math.abs(systemNowMs() - Date.now())).toBeLessThan(1000);
    });
});
