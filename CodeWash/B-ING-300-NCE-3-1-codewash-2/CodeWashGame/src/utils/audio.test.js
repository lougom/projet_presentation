import { describe, it, expect, vi, afterEach } from 'vitest';
import { safePlay, systemCreateAudio } from './audio';
import { createFakeAudio } from '../test/helpers';

afterEach(() => vi.unstubAllGlobals());

describe('safePlay', () => {
    it('plays the audio', () => {
        const { createAudio } = createFakeAudio();
        const audio = createAudio('a.mp3');
        safePlay(audio);
        expect(audio.playCalls).toBe(1);
    });

    it('sends a rejected play() (autoplay rules) to onError, without throwing', async () => {
        const onError = vi.fn();
        const { createAudio } = createFakeAudio({ playRejects: true });
        expect(() => safePlay(createAudio('a.mp3'), onError)).not.toThrow();
        await Promise.resolve();
        await Promise.resolve();
        expect(onError).toHaveBeenCalledTimes(1);
    });

    it('also handles a play() that throws or returns nothing (old browsers)', () => {
        const onError = vi.fn();
        expect(() => safePlay({ play: () => { throw new Error('boom'); } }, onError)).not.toThrow();
        expect(onError).toHaveBeenCalledTimes(1);
        expect(() => safePlay({ play: () => undefined }, onError)).not.toThrow();
    });
});

describe('systemCreateAudio', () => {
    it('creates a browser Audio for the given source', () => {
        const { FakeAudio, instances } = createFakeAudio();
        vi.stubGlobal('Audio', FakeAudio);
        const audio = systemCreateAudio('x.mp3');
        expect(audio).toBe(instances[0]);
        expect(audio.src).toBe('x.mp3');
    });
});
