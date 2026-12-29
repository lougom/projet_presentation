import { describe, it, expect } from "vitest";
import { createTranslator } from "./translate";

const english = {
  home: { title: "Level Up!" },
  loot: { levelReached: "LEVEL {level} REACHED!" },
  cards: { one: "{count} card", other: "{count} cards" },
  onlyEnglish: "Only in English",
};
const french = {
  home: { title: "Level Up !" },
  loot: { levelReached: "NIVEAU {level} ATTEINT !" },
  cards: { one: "{count} carte", other: "{count} cartes" },
};

describe("createTranslator", () => {
  const t = createTranslator(french, english, "fr");

  it("finds the text of a key, a path in the dictionary", () => {
    expect(t("home.title")).toBe("Level Up !");
  });

  it("replaces {name} by the value given", () => {
    expect(t("loot.levelReached", { level: 20 })).toBe("NIVEAU 20 ATTEINT !");
  });

  it("leaves a {name} without value as it is, so the mistake shows", () => {
    expect(t("loot.levelReached")).toBe("NIVEAU {level} ATTEINT !");
  });

  it("a text missing in the language is shown in English", () => {
    expect(t("onlyEnglish")).toBe("Only in English");
  });

  it("a text missing everywhere: the default given, else the key itself", () => {
    expect(t("data.skills.math.name", { default: "Math" })).toBe("Math");
    expect(t("nothing.here")).toBe("nothing.here");
    expect(t("home.title.deeper")).toBe("home.title.deeper");
  });

  it("a key that names a group of texts, not a text, gives the key", () => {
    expect(t("home")).toBe("home");
  });

  it("chooses the plural form with the rules of the language", () => {
    expect(t("cards", { count: 0 })).toBe("0 carte"); // French: 0 is singular
    expect(t("cards", { count: 1 })).toBe("1 carte");
    expect(t("cards", { count: 2 })).toBe("2 cartes");
    const tEnglish = createTranslator(english);
    expect(tEnglish("cards", { count: 0 })).toBe("0 cards");
    expect(tEnglish("cards", { count: 1 })).toBe("1 card");
  });

  it("a plural text without the form needed uses its 'other' form", () => {
    const tPolish = createTranslator(
      { cards: { one: "{count} karta", other: "{count} kart" } },
      {},
      "pl",
    );
    expect(tPolish("cards", { count: 3 })).toBe("3 kart"); // "few" is missing
  });
});
