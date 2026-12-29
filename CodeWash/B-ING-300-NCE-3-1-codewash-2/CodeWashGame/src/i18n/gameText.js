/**
 * Texts that come from the game data (src/constants/) and the game logic. The English text stays next to its data; the other
 * languages translate it by id, under "data" in their dictionary (e.g. data.skills.math.actionName).
 * A missing translation shows the English text. Names of creatures (Zombie, Ender Dragon...) and of
 * the themes' brands are proper nouns: they are not translated.
 */
import { SKILL_DATA } from "../constants/gameData";

const dataText = (t, path, english) => t(`data.${path}`, { default: english });

/** field: name, fantasyName, actionName or taskDescription of SKILL_DATA. */
export const skillText = (t, skill, field) =>
  dataText(t, `skills.${skill.id}.${field}`, skill[field]);

/** Name of a skill in the active theme: themes rename some skills ("Decryption" in the spy theme). */
export const themedSkillName = (t, themeId, theme, skill) => {
  const themedName = theme?.skills?.[skill.id]?.name;
  return themedName
    ? dataText(t, `themes.${themeId}.skills.${skill.id}`, themedName)
    : skillText(t, skill, "name");
};

export const themeName = (t, theme) =>
  dataText(t, `themes.${theme.id}.name`, theme.name);

/** Badge tiers: Wood, Stone, ... Obsidian, and Star. */
export const badgeName = (t, badge) => dataText(t, `badges.${badge}`, badge);

/** Achievement tiers: Bronze, Silver, ... Mythic (TIER_NAMES). */
export const tierName = (t, index, english) =>
  dataText(t, `tiers.${index}`, english);

export const achievementText = (t, achievement, field) =>
  dataText(t, `achievements.${achievement.id}.${field}`, achievement[field]);

/** Name of an achievement, or of the tier reached for a tiered one (tierIndex >= 0). */
export const achievementName = (t, achievement, tierIndex = -1) => {
  const tier = achievement.tiers?.[tierIndex];
  return tier
    ? dataText(
        t,
        `achievements.${achievement.id}.tiers.${tierIndex}`,
        tier.tierName,
      )
    : achievementText(t, achievement, "name");
};

/** field: name or description of a border effect. */
export const cosmeticText = (t, effect, field) =>
  dataText(t, `cosmetics.${effect.id}.${field}`, effect[field]);

/** "Frozen Zombie" in battle; each language sets the word order. `adjective`: the English one, or nothing. */
export const mobNameWithAura = (t, mobName, aura, adjective) =>
  adjective
    ? t("battle.mobWithAura", {
        mob: mobName,
        aura: dataText(t, `auras.${aura}`, adjective),
      })
    : mobName;

// The speech hook (hooks/useVoiceRecognition.js) reports the state of the microphone as English text.
const VOICE_STATUS_KEYS = {
  "Listening...": "voice.listening",
  "Mic permission denied": "voice.denied",
  "Mic not available": "voice.unavailable",
};

/** Under the word to read: what the player said, or the state of the microphone. */
export const voiceStatusText = (t, spokenText, isListening) => {
  if (!spokenText) return t(isListening ? "voice.listening" : "voice.off");
  const key = VOICE_STATUS_KEYS[spokenText];
  return key ? t(key) : spokenText;
};

const PROMPT_KEYS = {
  patterns: "challenges.patterns",
  writing: "challenges.writing",
  memory: "challenges.memory",
  manual: "challenges.manual",
};

/** What the challenge shows: a fixed instruction, or the word or the sum itself (reading, math). */
export const challengePrompt = (t, challenge) => {
  if (!challenge) return "";
  const key = PROMPT_KEYS[challenge.type];
  return key ? t(key) : challenge.question.replace("Write: ", "");
};

/** Same as skillText, from the id of the skill (a loot box only knows the id); an unknown skill shows its id. */
export const skillTextById = (t, skillId, field) => {
  const skill = SKILL_DATA.find((s) => s.id === skillId);
  return skill ? skillText(t, skill, field) : skillId;
};
