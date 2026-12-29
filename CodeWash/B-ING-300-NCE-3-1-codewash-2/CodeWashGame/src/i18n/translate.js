/**
 * Translation: finds the text of a key in a dictionary (src/i18n/locales/<language>.json).
 * A key is a path in the JSON: "settings.title" is { "settings": { "title": "..." } }.
 *
 * t(key, params) gives:
 *  - the text of the language, else the English text, else params.default, else the key itself
 *    (a missing text shows up on screen, it never crashes the game);
 *  - with "{name}" replaced by params.name;
 *  - for a text with plural forms ({ "one": ..., "other": ... }), the form of params.count,
 *    chosen with the plural rules of the language (in French, 0 and 1 are singular).
 */
export const DEFAULT_LANGUAGE = "en";

const lookup = (dictionary, key) =>
  key
    .split(".")
    .reduce(
      (node, part) =>
        node !== null && typeof node === "object" ? node[part] : undefined,
      dictionary,
    );

const interpolate = (text, params) =>
  text.replace(/\{(\w+)\}/g, (placeholder, name) =>
    params[name] === undefined ? placeholder : String(params[name]),
  );

export const createTranslator = (
  dictionary,
  fallback = {},
  language = DEFAULT_LANGUAGE,
) => {
  const plurals = new Intl.PluralRules(language);
  return (key, params = {}) => {
    let text =
      lookup(dictionary, key) ?? lookup(fallback, key) ?? params.default ?? key;
    if (typeof text === "object" && typeof params.count === "number") {
      text = text[plurals.select(params.count)] ?? text.other;
    }
    return typeof text === "string" ? interpolate(text, params) : key;
  };
};
