import React, { useEffect, useMemo, useState } from "react";
import { I18nContext } from "./I18nContext";
import {
  isSupported,
  LANGUAGES,
  pickLanguage,
  translatorFor,
} from "./languages";
import { loadLanguage, saveLanguage } from "../utils/persistence";
import { systemStorage } from "../utils/storage";

/**
 * Gives the whole game its language: the saved choice, else the browser's language, else English.
 * A new choice is used at once and saved (key language_v1, see utils/persistence.js).
 */
const I18nProvider = ({
  children,
  storage = systemStorage,
  browserLanguages = globalThis.navigator?.languages ?? [],
}) => {
  const [language, setCurrent] = useState(() =>
    pickLanguage(loadLanguage(storage), browserLanguages),
  );

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = translatorFor(language)("common.appTitle");
  }, [language]);

  const value = useMemo(
    () => ({
      language,
      languages: LANGUAGES,
      t: translatorFor(language),
      setLanguage: (code) => {
        if (!isSupported(code)) return;
        saveLanguage(storage, code);
        setCurrent(code);
      },
    }),
    [language, storage],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export default I18nProvider;
