import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createFakeAudio, fixedRandom, seededRandom } from '../test/helpers';

// Regression tests: they pin the behaviour of soundManager.js as it was before the audio was injected.
// The global Audio class is replaced by a fake, and the module is re-imported for each test
// because the sound manager keeps its state (volume, BGM) at module level.
let fake;
let sm;
beforeEach(async () => {
    fake = createFakeAudio();
    vi.stubGlobal('Audio', fake.FakeAudio);
    vi.resetModules();
    sm = await import('./soundManager');
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('UI sounds', () => {
    it('plays the named sound at the SFX volume (0.5 by default)', () => {
        sm.playClick();
        expect(fake.instances).toHaveLength(1);
        expect(fake.instances[0]).toMatchObject({ src: 'assets/sounds/ui/click.mp3', volume: 0.5, playCalls: 1 });
    });

    it('every named helper plays its own file', () => {
        sm.playActionCardLeft(); sm.playActionCardRight(); sm.playDeath(); sm.playFail(); sm.playLevelUp();
        sm.playNotification(); sm.playSuccessfulHit(); sm.playAchievement();
        expect(fake.instances.map((a) => a.src.split('/').pop())).toEqual([
            'actioncard_left.mp3', 'actioncard_right.mp3', 'death.mp3', 'fail.mp3', 'levelup.mp3',
            'notification.mp3', 'successful_hit.mp3', 'notification.mp3',
        ]);
    });

    it('an unknown sound name plays nothing', () => {
        sm.playUISound('does_not_exist');
        expect(fake.instances).toHaveLength(0);
    });

    it('follows the SFX volume', () => {
        sm.setSfxVolume(0.2);
        expect(sm.getSfxVolume()).toBe(0.2);
        sm.playClick();
        expect(fake.instances[0].volume).toBe(0.2);
    });

    it('a blocked play() (browser autoplay rules) never throws', async () => {
        const blocked = createFakeAudio({ playRejects: true });
        vi.stubGlobal('Audio', blocked.FakeAudio);
        expect(() => sm.playClick()).not.toThrow();
        await Promise.resolve();
        expect(blocked.instances[0].playCalls).toBe(1);
    });

    it('exposes the list of UI sound names', () => {
        expect(sm.UI_SOUND_NAMES).toEqual(['actioncard_left', 'actioncard_right', 'click', 'death', 'fail', 'levelup', 'notification', 'successful_hit']);
    });
});

describe('mob sounds', () => {
    it('plays hurt, death and say from the mob folder', () => {
        sm.playMobHurt('Zombie'); sm.playMobDeath('Zombie'); sm.playMobSay('Cow');
        expect(fake.instances.map((a) => a.src)).toEqual([
            'assets/sounds/mob/zombie/hurt.mp3', 'assets/sounds/mob/zombie/death.mp3', 'assets/sounds/mob/cow/say.mp3',
        ]);
    });

    it('uses the folder name, not the display name', () => {
        sm.playMobHurt('Enderman'); sm.playMobHurt('Magma Cube'); sm.playMobHurt('Bunny');
        expect(fake.instances.map((a) => a.src.split('/')[3])).toEqual(['endermen', 'magmacube', 'rabbit']);
    });

    it('an unmapped mob plays nothing', () => {
        sm.playMobHurt('Steve'); sm.playMobDeath('Steve'); sm.playMobSay('Steve');
        expect(fake.instances).toHaveLength(0);
    });

    it('uses the SFX volume', () => {
        sm.setSfxVolume(0.9);
        sm.playMobHurt('Zombie');
        expect(fake.instances[0].volume).toBe(0.9);
    });
});

describe('background music', () => {
    const tracks = ['calm1', 'calm2', 'calm3', 'piano1', 'piano2', 'piano3'].map((n) => `assets/sounds/bgm/${n}.mp3`);

    it('is the same manager every time', () => {
        expect(sm.getBGMManager()).toBe(sm.getBGMManager());
    });

    it('starts a random track at volume 0.3, once', () => {
        vi.spyOn(Math, 'random').mockImplementation(fixedRandom(0));
        const bgm = sm.getBGMManager();
        bgm.play();
        expect(fake.instances).toHaveLength(1);
        expect(fake.instances[0]).toMatchObject({ src: tracks[0], volume: 0.3, playCalls: 1 });
        expect(bgm.isPlaying).toBe(true);
        bgm.pause();
        bgm.play();
        expect(fake.instances).toHaveLength(1);
        expect(fake.instances[0].playCalls).toBe(2);
    });

    it('pause and toggle switch the playing state', () => {
        const bgm = sm.getBGMManager();
        bgm.toggle();
        expect(bgm.isPlaying).toBe(true);
        bgm.toggle();
        expect(bgm.isPlaying).toBe(false);
        expect(fake.instances[0].paused).toBe(true);
        bgm.pause();
        expect(bgm.isPlaying).toBe(false);
    });

    it('follows the BGM volume, also for an audio created later', () => {
        const bgm = sm.getBGMManager();
        bgm.setVolume(0.7);
        bgm.play();
        expect(fake.instances[0].volume).toBe(0.7);
        bgm.setVolume(0.1);
        expect(fake.instances[0].volume).toBe(0.1);
    });

    it('when a track ends, plays another one (never the same)', () => {
        const bgm = sm.getBGMManager();
        vi.spyOn(Math, 'random').mockImplementation(fixedRandom(0));
        bgm.play();
        const first = fake.instances[0].src;
        fake.instances[0].emit('ended');
        expect(fake.instances).toHaveLength(1);
        expect(fake.instances[0].src).not.toBe(first);
        expect(tracks).toContain(fake.instances[0].src);
        expect(fake.instances[0].playCalls).toBe(2);
    });

    it('after many tracks it never repeats the previous one', () => {
        const bgm = sm.getBGMManager();
        bgm.play();
        let previous = fake.instances[0].src;
        for (let i = 0; i < 50; i++) {
            fake.instances[0].emit('ended');
            expect(fake.instances[0].src).not.toBe(previous);
            previous = fake.instances[0].src;
        }
    });
});

describe('injected audio and random (no global Audio needed)', () => {
    it('plays through the injected createAudio and leaves the global Audio alone', async () => {
        vi.unstubAllGlobals();
        const globalAudio = vi.fn();
        vi.stubGlobal('Audio', globalAudio);
        const mine = createFakeAudio();
        const manager = sm.createSoundManager({ createAudio: mine.createAudio });
        manager.playClick();
        manager.playMobHurt('Zombie');
        expect(mine.instances.map((a) => a.src)).toEqual(['assets/sounds/ui/click.mp3', 'assets/sounds/mob/zombie/hurt.mp3']);
        expect(globalAudio).not.toHaveBeenCalled();
    });

    it('two managers do not share their volume', () => {
        const a = sm.createSoundManager({ createAudio: createFakeAudio().createAudio });
        const b = sm.createSoundManager({ createAudio: createFakeAudio().createAudio });
        a.setSfxVolume(0.1);
        expect(a.getSfxVolume()).toBe(0.1);
        expect(b.getSfxVolume()).toBe(0.5);
    });

    it('the injected random chooses the first music track', () => {
        const mine = createFakeAudio();
        const manager = sm.createSoundManager({ createAudio: mine.createAudio, random: () => 0 });
        manager.bgm.play();
        expect(mine.instances[0].src).toBe('assets/sounds/bgm/calm1.mp3');
    });

    it('with a seeded random the music order is repeatable', () => {
        const order = (seed) => {
            const mine = createFakeAudio();
            const manager = sm.createSoundManager({ createAudio: mine.createAudio, random: seededRandom(seed) });
            manager.bgm.play();
            const played = [mine.instances[0].src];
            for (let i = 0; i < 5; i++) { mine.instances[0].emit('ended'); played.push(mine.instances[0].src); }
            return played;
        };
        expect(order(8)).toEqual(order(8));
    });

    it('playSfx sends a refused play() to onError', async () => {
        const mine = createFakeAudio({ playRejects: true });
        const manager = sm.createSoundManager({ createAudio: mine.createAudio });
        const onError = vi.fn();
        manager.playSfx('assets/sounds/axolotl/note.mp3', onError);
        await Promise.resolve();
        await Promise.resolve();
        expect(onError).toHaveBeenCalledTimes(1);
        expect(mine.instances[0].volume).toBe(0.5);
    });

    it('playSfx plays the file at the SFX volume', () => {
        const mine = createFakeAudio();
        const manager = sm.createSoundManager({ createAudio: mine.createAudio });
        manager.setSfxVolume(0.8);
        manager.playSfx('assets/sounds/ui/fail.mp3');
        expect(mine.instances[0]).toMatchObject({ src: 'assets/sounds/ui/fail.mp3', volume: 0.8, playCalls: 1 });
    });
});
