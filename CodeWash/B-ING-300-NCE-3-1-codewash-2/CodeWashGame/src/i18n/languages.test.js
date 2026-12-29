import { describe, it, expect } from "vitest";
import {
  DICTIONARIES,
  isSupported,
  LANGUAGES,
  pickLanguage,
  translatorFor,
} from "./languages";

describe("languages", () => {
  it("every file of src/i18n/locales is a language, named in its own language", () => {
    expect(Object.keys(DICTIONARIES).sort()).toEqual(["en", "fr"]);
    expect(LANGUAGES).toEqual([
      { code: "en", name: "English" },
      { code: "fr", name: "Français" },
    ]);
  });

  it("knows which codes are supported", () => {
    expect(isSupported("fr")).toBe(true);
    expect(isSupported("de")).toBe(false);
    expect(isSupported("toString")).toBe(false); // not fooled by the object's own methods
    expect(isSupported(null)).toBe(false);
  });

  it("gives the translator of a language, with English for what it misses", () => {
    expect(translatorFor("fr")("settings.title")).toBe("Réglages");
    expect(translatorFor("en")("settings.title")).toBe("Settings");
    expect(translatorFor("de")("settings.title")).toBe("Settings");
  });
});

describe("pickLanguage", () => {
  it("the saved choice comes first", () => {
    expect(pickLanguage("en", ["fr-FR"])).toBe("en");
    expect(pickLanguage("fr", ["en-US"])).toBe("fr");
  });

  it("without a choice: the first supported language of the browser, region ignored", () => {
    expect(pickLanguage(null, ["de-DE", "fr-BE", "en"])).toBe("fr");
    expect(pickLanguage(null, ["FR"])).toBe("fr");
  });

  it("a saved language that no longer exists is skipped", () => {
    expect(pickLanguage("de", ["fr"])).toBe("fr");
  });

  it("English when nothing matches, or when the browser says nothing", () => {
    expect(pickLanguage(null, ["ja-JP"])).toBe("en");
    expect(pickLanguage(null)).toBe("en");
  });
});
