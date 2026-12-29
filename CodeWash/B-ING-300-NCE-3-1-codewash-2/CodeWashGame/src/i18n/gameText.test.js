import { describe, it, expect } from "vitest";
import { translatorFor } from "./languages";
import {
  achievementName,
  achievementText,
  badgeName,
  challengePrompt,
  cosmeticText,
  mobNameWithAura,
  skillText,
  skillTextById,
  themedSkillName,
  themeName,
  tierName,
  voiceStatusText,
} from "./gameText";
import { SKILL_DATA, THEME_CONFIG, THEMES_LIST } from "../constants/gameData";
import { ACHIEVEMENTS } from "../constants/achievements";
import { ACHIEVEMENT_EFFECTS, BORDER_EFFECTS } from "../constants/cosmetics";

const en = translatorFor("en");
const fr = translatorFor("fr");
/** A language that translates nothing: every game text falls back to the English of the data. */
const none = translatorFor("xx");

const math = SKILL_DATA.find((skill) => skill.id === "math");
const kpop = THEMES_LIST.find((theme) => theme.id === "kpop");

describe("texts of the game data", () => {
  it("English is the text of the data itself", () => {
    expect(skillText(en, math, "actionName")).toBe("Calculate!");
    expect(skillText(none, math, "actionName")).toBe("Calculate!");
    expect(skillText(fr, math, "actionName")).toBe("Calculer !");
  });

  it("finds a skill from its id; an unknown skill shows its id", () => {
    expect(skillTextById(fr, "math", "name")).toBe("Maths");
    expect(skillTextById(fr, "juggling", "name")).toBe("juggling");
  });

  it("a theme can rename the skills", () => {
    expect(themedSkillName(en, "spy", THEME_CONFIG.spy, math)).toBe("Gadgetry");
    expect(themedSkillName(fr, "spy", THEME_CONFIG.spy, math)).toBe("Gadgets");
    // No theme, or a theme that keeps the name: the name of the skill.
    expect(themedSkillName(fr, "none", undefined, math)).toBe("Maths");
    expect(themedSkillName(fr, "none", { skills: {} }, math)).toBe("Maths");
  });

  it("theme names that are brands stay as they are", () => {
    expect(themeName(fr, kpop)).toBe("K-Pop Demon Hunters");
    expect(themeName(fr, { id: "spy", name: "Spy" })).toBe("Espion");
  });

  it("badges and achievement tiers", () => {
    expect(badgeName(fr, "Stone")).toBe("Pierre");
    expect(badgeName(en, "Stone")).toBe("Stone");
    expect(tierName(fr, 1, "Silver")).toBe("Argent");
    expect(tierName(none, 1, "Silver")).toBe("Silver");
  });

  it("achievements: name, description, and the name of the tier reached", () => {
    const hunter = ACHIEVEMENTS.phantom_hunter;
    expect(achievementName(en, hunter)).toBe(hunter.name);
    expect(achievementName(en, hunter, 1)).toBe("Silver Ghost Buster");
    expect(achievementName(fr, hunter, 1)).toBe(
      "Chasseur de fantômes d'argent",
    );
    expect(achievementName(fr, hunter, -1)).toBe("Chasseur de fantômes");
    expect(achievementName(fr, ACHIEVEMENTS.speed_demon, 3)).toBe("Éclair"); // not tiered
    expect(achievementText(fr, ACHIEVEMENTS.speed_demon, "description")).toBe(
      "Termine 10 combats dans la même session",
    );
  });

  it("border effects", () => {
    const copper = BORDER_EFFECTS.find((effect) => effect.id === "gradient");
    expect(cosmeticText(en, copper, "name")).toBe("Copper");
    expect(cosmeticText(fr, copper, "name")).toBe("Cuivre");
    expect(cosmeticText(fr, ACHIEVEMENT_EFFECTS[0], "description")).toBe(
      "Arcs électriques instables",
    );
  });
});

describe("texts of the fight", () => {
  it("a monster with an aura: each language puts the words in its own order", () => {
    expect(mobNameWithAura(en, "Zombie", "frost", "Frozen")).toBe(
      "Frozen Zombie",
    );
    expect(mobNameWithAura(fr, "Zombie", "frost", "Frozen")).toBe(
      "Zombie de givre",
    );
    expect(mobNameWithAura(fr, "Zombie", "frost", false)).toBe("Zombie");
  });

  it("the state of the microphone, or what the player said", () => {
    expect(voiceStatusText(fr, "", true)).toBe("J'écoute...");
    expect(voiceStatusText(fr, "", false)).toBe("Micro coupé");
    expect(voiceStatusText(fr, "Listening...", true)).toBe("J'écoute...");
    expect(voiceStatusText(fr, "Mic permission denied", false)).toBe(
      "Micro non autorisé",
    );
    expect(voiceStatusText(fr, "Mic not available", false)).toBe(
      "Micro indisponible",
    );
    expect(voiceStatusText(fr, "tree", true)).toBe("tree");
  });

  it("what a challenge asks: an instruction, or the word or sum itself", () => {
    expect(challengePrompt(fr, null)).toBe("");
    expect(challengePrompt(fr, { type: "memory" })).toBe("Trouve les paires !");
    expect(challengePrompt(en, { type: "patterns" })).toBe("Simon Says!");
    expect(
      challengePrompt(fr, { type: "writing", question: "Write: cat" }),
    ).toBe("Épelle-le !");
    expect(challengePrompt(fr, { type: "manual", question: "Clean" })).toBe(
      "Tâche terminée ?",
    );
    expect(challengePrompt(fr, { type: "math", question: "2 + 3 = ?" })).toBe(
      "2 + 3 = ?",
    );
    expect(
      challengePrompt(fr, { type: "reading", question: "Write: tree" }),
    ).toBe("tree");
  });
});
