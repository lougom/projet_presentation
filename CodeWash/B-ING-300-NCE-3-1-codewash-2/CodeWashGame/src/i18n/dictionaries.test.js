import { describe, it, expect } from "vitest";
import { DICTIONARIES } from "./languages";
import { BADGE_TIERS, SKILL_DATA, THEME_CONFIG } from "../constants/gameData";
import { ACHIEVEMENTS, TIER_NAMES } from "../constants/achievements";
import { ACHIEVEMENT_EFFECTS, BORDER_EFFECTS } from "../constants/cosmetics";
import { AURA_ADJECTIVES } from "../utils/mobDisplayUtils";

/**
 * Completeness of the dictionaries: a language added as a file (src/i18n/locales) is checked
 * here without writing a test. English is the reference for the texts of the screens; the texts
 * of the game data have their English in src/constants and are listed from there.
 */

/** "settings.title" -> text, for every text of a dictionary (plural forms count as one text). */
const texts = (node, prefix = "") =>
  Object.entries(node).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string") return [[path, value]];
    if ("other" in value) return [[path, value.other]];
    return texts(value, path);
  });
const placeholders = (text) => (text.match(/\{\w+\}/g) ?? []).sort();

/** Every text of the game data that another language has to translate. */
const dataKeys = () => {
  const skillFields = ["name", "fantasyName", "actionName", "taskDescription"];
  const effects = [...BORDER_EFFECTS, ...ACHIEVEMENT_EFFECTS];
  const badges = new Set([
    ...BADGE_TIERS.map((tier) => tier.title),
    ...effects.map((effect) => effect.badge).filter(Boolean),
  ]);
  return [
    ...SKILL_DATA.flatMap((skill) =>
      skillFields.map((field) => `skills.${skill.id}.${field}`),
    ),
    ...Object.entries(THEME_CONFIG).flatMap(([id, theme]) => [
      `themes.${id}.name`,
      ...Object.keys(theme.skills).map(
        (skill) => `themes.${id}.skills.${skill}`,
      ),
    ]),
    ...[...badges].map((badge) => `badges.${badge}`),
    ...TIER_NAMES.map((_, index) => `tiers.${index}`),
    ...Object.keys(AURA_ADJECTIVES).map((aura) => `auras.${aura}`),
    ...effects.flatMap((effect) => [
      `cosmetics.${effect.id}.name`,
      `cosmetics.${effect.id}.description`,
    ]),
    ...Object.values(ACHIEVEMENTS).flatMap((achievement) => [
      `achievements.${achievement.id}.name`,
      `achievements.${achievement.id}.description`,
      ...(achievement.tiers ?? []).map(
        (_, index) => `achievements.${achievement.id}.tiers.${index}`,
      ),
    ]),
  ].map((key) => `data.${key}`);
};

const english = DICTIONARIES.en;
const englishTexts = new Map(texts(english));
const others = Object.entries(DICTIONARIES).filter(([code]) => code !== "en");

describe("dictionaries", () => {
  it("English has no data part: the English of the game data is in src/constants", () => {
    expect(english.data).toBeUndefined();
  });

  it("there is at least one language besides English", () => {
    expect(others.length).toBeGreaterThan(0);
  });

  it("no text is empty", () => {
    for (const [code, dictionary] of Object.entries(DICTIONARIES)) {
      const empty = texts(dictionary)
        .filter(([, text]) => text.trim() === "")
        .map(([key]) => `${code}: ${key}`);
      expect(empty).toEqual([]);
    }
  });

  describe.each(others)("%s", (code, dictionary) => {
    const own = new Map(texts(dictionary));

    it("translates every text of the screens", () => {
      const missing = [...englishTexts.keys()].filter((key) => !own.has(key));
      expect(missing).toEqual([]);
    });

    it("keeps the same {values} as English, so nothing is lost on screen", () => {
      const different = [...englishTexts]
        .filter(([key]) => own.has(key))
        .filter(
          ([key, text]) =>
            placeholders(own.get(key)).join() !== placeholders(text).join(),
        )
        .map(([key]) => key);
      expect(different).toEqual([]);
    });

    it("has no text that English does not have (a typo in a key)", () => {
      const unknown = [...own.keys()].filter(
        (key) => !key.startsWith("data.") && !englishTexts.has(key),
      );
      expect(unknown).toEqual([]);
    });

    it("translates every text of the game data", () => {
      const missing = dataKeys().filter((key) => !own.has(key));
      expect(missing).toEqual([]);
    });

    it("has no game data that does not exist (a removed or renamed id)", () => {
      const known = new Set(dataKeys());
      const unknown = [...own.keys()].filter(
        (key) => key.startsWith("data.") && !known.has(key),
      );
      expect(unknown).toEqual([]);
    });
  });
});
