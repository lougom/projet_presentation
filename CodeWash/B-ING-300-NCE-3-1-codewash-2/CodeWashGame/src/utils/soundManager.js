/**
 * Sound Manager Utility
 * Centralized sound management for the game including BGM shuffle, UI sounds, and mob sounds.
 *
 * `createSoundManager({ createAudio, random })` builds a manager whose audio and randomness are injected
 * (tests pass fakes). The functions exported at the bottom use the real ones and are what the game calls.
 */

import { systemRandom, randomInt } from './random';
import { systemCreateAudio, safePlay } from './audio';

// BGM tracks discovered from public/assets/sounds/bgm/
const BGM_TRACKS = [
    'assets/sounds/bgm/calm1.mp3',
    'assets/sounds/bgm/calm2.mp3',
    'assets/sounds/bgm/calm3.mp3',
    'assets/sounds/bgm/piano1.mp3',
    'assets/sounds/bgm/piano2.mp3',
    'assets/sounds/bgm/piano3.mp3'
];

// UI sound paths
const UI_SOUNDS = {
    actioncard_left: 'assets/sounds/ui/actioncard_left.mp3',
    actioncard_right: 'assets/sounds/ui/actioncard_right.mp3',
    click: 'assets/sounds/ui/click.mp3',
    death: 'assets/sounds/ui/death.mp3',
    fail: 'assets/sounds/ui/fail.mp3',
    levelup: 'assets/sounds/ui/levelup.mp3',
    notification: 'assets/sounds/ui/notification.mp3',
    successful_hit: 'assets/sounds/ui/successful_hit.mp3'
};

// Mob name to folder name mapping (handles differences between display names and folder names)
const MOB_FOLDER_MAP = {
    // Hostile mobs
    'Zombie': 'zombie',
    'Creeper': 'creeper',
    'Skeleton': 'skeleton',
    'Spider': 'spider',
    'Enderman': 'endermen',
    'Blaze': 'blaze',
    'Ghast': 'ghast',
    'Slime': 'slime',
    'Phantom': 'phantom',
    'Piglin': 'piglin',
    'Hoglin': 'hoglin',
    'Drowned': 'drowned',
    'Pillager': 'pillager',
    'Evoker': 'evoker',
    'Guardian': 'guardian',
    'Magma Cube': 'magmacube',
    'Witch': 'witch',
    // Boss mobs
    'Ender Dragon': 'enderdragon',
    'Wither': 'wither',
    'Warden': 'warden',
    // Miniboss mobs
    'Elder Guardian': 'elderguardian',
    'Ravager': 'ravager',
    'Wither Skeleton': 'wither_skeleton',
    'Creaking': 'creaking',
    // Friendly mobs
    'Cat': 'cat',
    'Chicken': 'chicken',
    'Cow': 'cow',
    'Pig': 'pig',
    'Sheep': 'sheep',
    'Wolf': 'wolf',
    'Dolphin': 'dolphin',
    'Fox': 'fox',
    'Panda': 'panda',
    'Parrot': 'parrot',
    'Horse': 'horse',
    'Turtle': 'turtle',
    'Rabbit': 'rabbit',
    'Bunny': 'rabbit',
    'Mooshroom': 'mooshroom',
    'Polar Bear': 'polarbear',
    'Llama': 'llama',
    'Bat': 'bat',
    'Bee': 'bee',
    'Villager': 'villager',
    'Iron Golem': 'irongolem',
    'Wandering Trader': 'wandering_trader',
    'Strider': 'strider'
};

// Class for managing BGM playback with shuffle
class BGMManager {
    constructor({ createAudio = systemCreateAudio, random = systemRandom } = {}) {
        this.createAudio = createAudio;
        this.random = random;
        this.audio = null;
        this.volume = 0.3;
        this.isPlaying = false;
        this.currentTrackIndex = -1;
        this.tracks = [...BGM_TRACKS];
    }

    setVolume(vol) {
        this.volume = vol;
        if (this.audio) {
            this.audio.volume = vol;
        }
    }

    getRandomTrack() {
        // Get a random track that's different from the current one
        const availableIndices = this.tracks
            .map((_, i) => i)
            .filter(i => i !== this.currentTrackIndex);
        
        // If only one track or no other tracks available, return current
        if (availableIndices.length === 0) {
            return this.currentTrackIndex >= 0 ? this.currentTrackIndex : 0;
        }
        
        const randomIndex = randomInt(this.random, availableIndices.length);
        return availableIndices[randomIndex];
    }

    play() {
        if (!this.audio) {
            this.currentTrackIndex = this.getRandomTrack();
            this.audio = this.createAudio(this.tracks[this.currentTrackIndex]);
            this.audio.volume = this.volume;
            
            // When a track ends, play a new random track
            this.audio.addEventListener('ended', () => {
                this.playNextTrack();
            });
        }
        
        safePlay(this.audio);
        this.isPlaying = true;
    }

    playNextTrack() {
        this.currentTrackIndex = this.getRandomTrack();
        if (this.audio) {
            this.audio.src = this.tracks[this.currentTrackIndex];
            this.audio.volume = this.volume; // Ensure volume is set for new track
            safePlay(this.audio);
        }
    }

    pause() {
        if (this.audio) {
            this.audio.pause();
            this.isPlaying = false;
        }
    }

    toggle() {
        if (this.isPlaying) {
            this.pause();
        } else {
            this.play();
        }
    }
}

/**
 * Build a sound manager.
 * @param {{ createAudio?: (src: string) => object, random?: () => number }} [deps] - see audio.js and random.js
 */
export const createSoundManager = ({ createAudio = systemCreateAudio, random = systemRandom } = {}) => {
    const bgm = new BGMManager({ createAudio, random });

    // SFX volume (separate from BGM)
    let sfxVolume = 0.5;

    /**
     * Play any sound file once, at the SFX volume.
     * @param {string} path - sound file path
     * @param {() => void} [onError] - called if the browser refuses or the file cannot be played
     */
    const playSfx = (path, onError) => {
        const audio = createAudio(path);
        audio.volume = sfxVolume;
        safePlay(audio, onError);
    };

    /**
     * Play a UI sound
     * @param {string} soundName - Name of the UI sound (click, death, fail, levelup, etc.)
     */
    const playUISound = (soundName) => {
        const path = UI_SOUNDS[soundName];
        if (!path) return;
        playSfx(path);
    };

    // Only explicit mappings are used, to avoid loading files that do not exist
    const playMobSound = (kind) => (mobName) => {
        const folder = MOB_FOLDER_MAP[mobName] || null;
        if (!folder) return;
        // Standardized naming: every mob folder has hurt.mp3, death.mp3 and say.mp3
        playSfx(`assets/sounds/mob/${folder}/${kind}.mp3`);
    };

    return {
        bgm,
        playSfx,
        playUISound,
        setSfxVolume: (vol) => { sfxVolume = vol; },
        getSfxVolume: () => sfxVolume,
        playActionCardLeft: () => playUISound('actioncard_left'),
        playActionCardRight: () => playUISound('actioncard_right'),
        playClick: () => playUISound('click'),
        playDeath: () => playUISound('death'), // player death
        playFail: () => playUISound('fail'), // player takes damage but doesn't die
        playLevelUp: () => playUISound('levelup'),
        playNotification: () => playUISound('notification'),
        playSuccessfulHit: () => playUISound('successful_hit'),
        playAchievement: () => playUISound('notification'), // achievement unlock uses the notification sound
        playMobHurt: playMobSound('hurt'),
        playMobDeath: playMobSound('death'),
        playMobSay: playMobSound('say'), // friendly mobs
    };
};

// The manager the game uses: real audio, real randomness.
const defaultManager = createSoundManager();

export const getBGMManager = () => defaultManager.bgm;
export const setSfxVolume = defaultManager.setSfxVolume;
export const getSfxVolume = defaultManager.getSfxVolume;
export const playSfx = defaultManager.playSfx;
export const playUISound = defaultManager.playUISound;
export const playActionCardLeft = defaultManager.playActionCardLeft;
export const playActionCardRight = defaultManager.playActionCardRight;
export const playClick = defaultManager.playClick;
export const playDeath = defaultManager.playDeath;
export const playFail = defaultManager.playFail;
export const playLevelUp = defaultManager.playLevelUp;
export const playNotification = defaultManager.playNotification;
export const playSuccessfulHit = defaultManager.playSuccessfulHit;
export const playAchievement = defaultManager.playAchievement;
export const playMobHurt = defaultManager.playMobHurt;
export const playMobDeath = defaultManager.playMobDeath;
export const playMobSay = defaultManager.playMobSay;

// Export UI sound names for reference
export const UI_SOUND_NAMES = Object.keys(UI_SOUNDS);
