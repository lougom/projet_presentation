/**
 * The languages of the game. Every file of ./locales is one language, named by its code
 * (en.json, fr.json, ...): adding a language is adding a file, no code changes
 * (see docs_justif/TRANSLATION.md). English is the reference and the fallback.
 */
import { createTranslator, DEFAULT_LANGUAGE } from "./translate";

const files = import.meta.glob("./locales/*.json", {
  eager: true,
  import: "default",
});

export const DICTIONARIES = Object.fromEntries(
  Object.entries(files).map(([path, dictionary]) => [
    path.slice(path.lastIndexOf("/") + 1, -".json".length),
    dictionary,
  ]),
);

/** For the language menu: [{ code, name }], each name written in its own language ("Français"). */
export const LANGUAGES = Object.keys(DICTIONARIES)
  .sort()
  .map((code) => ({ code, name: DICTIONARIES[code].language.name }));

export const isSupported = (code) => Object.hasOwn(DICTIONARIES, code);

export const translatorFor = (code) =>
  createTranslator(
    DICTIONARIES[code] ?? {},
    DICTIONARIES[DEFAULT_LANGUAGE],
    code,
  );

/** The first supported of: the saved choice, the browser's languages ("fr-FR" counts as "fr"), English. */
export const pickLanguage = (saved, browserLanguages = []) =>
  [
    saved,
    ...browserLanguages.map((tag) => String(tag).split("-")[0].toLowerCase()),
  ].find(isSupported) ?? DEFAULT_LANGUAGE;
