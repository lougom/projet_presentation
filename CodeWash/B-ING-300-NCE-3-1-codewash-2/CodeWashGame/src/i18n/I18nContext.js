import { createContext } from "react";
import { LANGUAGES, translatorFor } from "./languages";
import { DEFAULT_LANGUAGE } from "./translate";

/** Without an I18nProvider (a component tested alone), the game speaks English and cannot switch. */
export const I18nContext = createContext({
  language: DEFAULT_LANGUAGE,
  languages: LANGUAGES,
  t: translatorFor(DEFAULT_LANGUAGE),
  setLanguage: () => {},
});
