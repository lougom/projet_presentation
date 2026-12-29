import {getEncounterType} from './gameUtils';
// Helper to get the aura for the current mob encounter
export const getAuraForSkill = (skillConfig, userSkill) => {
    // Memory and Cleaning don't use auras
    if (skillConfig.id === 'memory' || skillConfig.id === 'cleaning') {
        return null;
    }
    
    const encounterType = getEncounterType(userSkill.level);
    
    if (encounterType === 'boss') {
        return userSkill.currentBossAura;
    }
    
    if (encounterType === 'miniboss') {
        return userSkill.currentMinibossAura;
    }
    
    // Combat skills have their own auras
    const combatSkillAuras = {
        'reading': userSkill.readingMobAura,
        'math': userSkill.mathMobAura,
        'writing': userSkill.writingMobAura,
        'patterns': userSkill.patternMobAura
    };
    
    return combatSkillAuras[skillConfig.id] || null;
};
