import { SKILL_DATA } from '../constants/gameData';
import { systemStorage } from './storage';
import { systemRandom } from './random';
import { getRandomAura } from './mobDisplayUtils';
import { getDefaultStats} from './achievementUtils';

import {
  getRandomMob,
  getRandomFriendlyMob,
  getRandomMiniboss,
  getRandomBoss,
  calculateMobHealth,
  
} from "../utils/gameUtils";

export const getStorageKey = (profileId) => `heroSkills_v23_p${profileId}`;

// Key used before profiles existed: profile 1 still reads it when it has no save of its own.
export const LEGACY_STORAGE_KEY = 'heroSkills_v23';

/** I/O: the raw saved text of a profile (or null), with the legacy fallback for profile 1. */
export const readSavedProfile = (storage, profileId) => {
    let saved = storage.getItem(getStorageKey(profileId));
    if (!saved && profileId === 1) saved = storage.getItem(LEGACY_STORAGE_KEY);
    return saved;
};

/** Pure: the skills of a new player. All randomness comes from `random`. */
export const createInitialSkills = (random = systemRandom) => {
    const initial = {};
    // Initialize each skill with level, xp, currentMob, difficulty (1-7), earnedBadges array,
    // mobHealth for HP-based combat, and death/recovery state
    SKILL_DATA.forEach(skill => { 
        const initialDifficulty = 1;
        initial[skill.id] = { 
            level: 1, 
            xp: 0, 
            currentMob: getRandomMob(null, random),
            difficulty: initialDifficulty,  // Per-skill difficulty (1-7)
            earnedBadges: [], // Array of earned badge tier numbers (1-7)
            mobHealth: calculateMobHealth(initialDifficulty), // Mob's current HP
            mobMaxHealth: calculateMobHealth(initialDifficulty), // Mob's max HP
            lostLevel: false, // True if player died and lost a level
            recoveryDifficulty: null, // Difficulty to suggest for recovery
            memoryMob: skill.id === 'memory' ? getRandomFriendlyMob(random) : null, // Stable mob for Memory card display
            patternMob: skill.id === 'patterns' ? getRandomMob(null, random) : null, // Stable hostile mob for Patterns card display
            currentMiniboss: getRandomMiniboss(random), // Stable miniboss for miniboss encounters
            currentBoss: getRandomBoss(random), // Stable boss for boss encounters
            readingMob: skill.id === 'reading' ? getRandomMob(null, random) : null, // Stable mob for Reading card display
            mathMob: skill.id === 'math' ? getRandomMob(null, random) : null, // Stable mob for Math card display
            writingMob: skill.id === 'writing' ? getRandomMob(null, random) : null, // Stable mob for Writing card display
            // Auras for each mob type
            readingMobAura: skill.id === 'reading' ? getRandomAura(random) : null,
            mathMobAura: skill.id === 'math' ? getRandomAura(random) : null,
            writingMobAura: skill.id === 'writing' ? getRandomAura(random) : null,
            patternMobAura: skill.id === 'patterns' ? getRandomAura(random) : null,
            currentMinibossAura: getRandomAura(random), // Aura for miniboss encounters
            currentBossAura: getRandomAura(random) // Aura for boss encounters
        }; 
    });
    return initial;
};

/** Pure: apply saved data on top of the default skills, filling what old saves lack (backward compatibility). */
export const mergeSavedSkills = (initial, data, random = systemRandom) => {
            Object.keys(data).forEach(key => { 
                initial[key] = { ...initial[key], ...data[key] };
                // Ensure difficulty exists (backward compatibility)
                if (typeof initial[key].difficulty !== 'number') {
                    initial[key].difficulty = 1;
                }
                // Ensure earnedBadges array exists (backward compatibility)
                if (!Array.isArray(initial[key].earnedBadges)) {
                    initial[key].earnedBadges = [];
                }
                // Ensure mobHealth exists (backward compatibility)
                if (typeof initial[key].mobHealth !== 'number') {
                    const diff = initial[key].difficulty || 1;
                    initial[key].mobHealth = calculateMobHealth(diff);
                    initial[key].mobMaxHealth = calculateMobHealth(diff);
                }
                // Ensure death/recovery state exists
                if (typeof initial[key].lostLevel !== 'boolean') {
                    initial[key].lostLevel = false;
                }
                if (initial[key].recoveryDifficulty === undefined) {
                    initial[key].recoveryDifficulty = null;
                }
                // Ensure memoryMob exists for memory skill (backward compatibility)
                if (key === 'memory' && !initial[key].memoryMob) {
                    initial[key].memoryMob = getRandomFriendlyMob(random);
                }
                // Ensure patternMob exists for patterns skill (backward compatibility)
                if (key === 'patterns' && !initial[key].patternMob) {
                    initial[key].patternMob = getRandomMob(null, random);
                }
                // Ensure combat skill mobs exist (backward compatibility)
                if (key === 'reading' && !initial[key].readingMob) {
                    initial[key].readingMob = getRandomMob(null, random);
                }
                if (key === 'math' && !initial[key].mathMob) {
                    initial[key].mathMob = getRandomMob(null, random);
                }
                if (key === 'writing' && !initial[key].writingMob) {
                    initial[key].writingMob = getRandomMob(null, random);
                }
                // Ensure auras exist for combat skill mobs (backward compatibility)
                if (key === 'reading' && !initial[key].readingMobAura) {
                    initial[key].readingMobAura = getRandomAura(random);
                }
                if (key === 'math' && !initial[key].mathMobAura) {
                    initial[key].mathMobAura = getRandomAura(random);
                }
                if (key === 'writing' && !initial[key].writingMobAura) {
                    initial[key].writingMobAura = getRandomAura(random);
                }
                if (key === 'patterns' && !initial[key].patternMobAura) {
                    initial[key].patternMobAura = getRandomAura(random);
                }
                // Ensure miniboss and boss mobs exist for combat skills (backward compatibility)
                // Only initialize for skills that use the encounter type system (not cleaning or memory)
                if (key !== 'cleaning' && key !== 'memory') {
                    if (!initial[key].currentMiniboss) {
                        initial[key].currentMiniboss = getRandomMiniboss(random);
                    }
                    if (!initial[key].currentBoss) {
                        initial[key].currentBoss = getRandomBoss(random);
                    }
                    if (!initial[key].currentMinibossAura) {
                        initial[key].currentMinibossAura = getRandomAura(random);
                    }
                    if (!initial[key].currentBossAura) {
                        initial[key].currentBossAura = getRandomAura(random);
                    }
                }
            });
    return initial;
};

/**
 * Load the skills of a profile.
 * @param {number} profileId
 * @param {{ storage?: object, random?: () => number }} [deps] - injected storage (see storage.js) and random source
 */
export const loadSkills = (profileId, { storage = systemStorage, random = systemRandom } = {}) => {
    const initial = createInitialSkills(random);
    const saved = readSavedProfile(storage, profileId);
    try {
        if (saved) {
            const parsed = JSON.parse(saved);
            return mergeSavedSkills(initial, parsed.skills || parsed, random);
        }
    } catch (e) {
        console.warn('Failed to parse saved skills:', e);
    }
    return initial;
};


export const loadTheme = (profileId, { storage = systemStorage } = {}) => {
    const saved = readSavedProfile(storage, profileId);
    try {
        return JSON.parse(saved).theme || 'minecraft';
    } catch (e) {
        console.warn('Failed to parse theme:', e);
    }
    return 'minecraft';
};


export const loadStats = (profileId, { storage = systemStorage } = {}) => {
    const saved = readSavedProfile(storage, profileId);
    try {
        const data = JSON.parse(saved);
        if (data.stats) {
            // Merge with default stats to ensure all fields exist
            return { ...getDefaultStats(), ...data.stats };
        }
    } catch (e) {
        console.warn('Failed to parse stats:', e);
    }
    return getDefaultStats();
};



export const getProfileStats = (id, liveSkills = null , activeTheme = 'minecraft', { storage = systemStorage } = {}) => {
    const initial = {};
    SKILL_DATA.forEach(skill => { initial[skill.id] = { level: 1 }; });
    
    // Use live skills if provided (for current profile with pending state changes)
    if (liveSkills) {
        let totalLevel = 0;
        let highestLevel = 0;
        Object.values(liveSkills).forEach(s => {
            if (s && typeof s.level === 'number') {
                totalLevel += s.level;
                if (s.level > highestLevel) highestLevel = s.level;
            }
        });
        return { totalLevel, highestLevel, skills: liveSkills, theme: activeTheme };
    }
    
    const saved = readSavedProfile(storage, id);
    if (!saved) return null;
    try {
        const data = JSON.parse(saved);
        const skillsData = data.skills || data;
        const theme = data.theme || 'minecraft';
        let totalLevel = 0;
        let highestLevel = 0;
        Object.values(skillsData).forEach(s => {
            if (s && typeof s.level === 'number') {
                totalLevel += s.level;
                if (s.level > highestLevel) highestLevel = s.level;
            }
        });
        return { totalLevel, highestLevel, skills: skillsData, theme };
    } catch (e) {
        console.warn('Failed to parse profile stats:', e);
        return null;
    }
};