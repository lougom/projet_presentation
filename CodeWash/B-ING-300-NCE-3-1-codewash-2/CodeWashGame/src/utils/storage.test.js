import { describe, it, expect, vi, afterEach } from 'vitest';
import { systemStorage, readJSON, writeJSON } from './storage';
import { createMemoryStorage } from '../test/helpers';

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('readJSON / writeJSON', () => {
    it('round-trips a value through the storage', () => {
        const storage = createMemoryStorage();
        writeJSON(storage, 'k', { a: [1, 2], b: 'x' });
        expect(storage.getItem('k')).toBe('{"a":[1,2],"b":"x"}');
        expect(readJSON(storage, 'k')).toEqual({ a: [1, 2], b: 'x' });
    });

    it('gives the fallback for a missing key', () => {
        expect(readJSON(createMemoryStorage(), 'nope', 'fallback')).toBe('fallback');
    });

    it('gives the fallback, with a warning, for invalid JSON', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        expect(readJSON(createMemoryStorage({ k: '{bad' }), 'k', 42)).toBe(42);
        expect(warn).toHaveBeenCalled();
    });
});

describe('systemStorage', () => {
    it('delegates to localStorage', () => {
        const fake = createMemoryStorage();
        vi.stubGlobal('localStorage', fake);
        systemStorage.setItem('a', '1');
        expect(systemStorage.getItem('a')).toBe('1');
        systemStorage.removeItem('a');
        expect(systemStorage.getItem('a')).toBeNull();
    });

    it('never throws when the browser refuses (private mode, quota, no localStorage)', () => {
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        const broken = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('quota'); }, removeItem: () => { throw new Error('denied'); } };
        vi.stubGlobal('localStorage', broken);
        expect(systemStorage.getItem('a')).toBeNull();
        expect(() => systemStorage.setItem('a', '1')).not.toThrow();
        expect(() => systemStorage.removeItem('a')).not.toThrow();
        vi.stubGlobal('localStorage', undefined);
        expect(systemStorage.getItem('a')).toBeNull();
    });
});
