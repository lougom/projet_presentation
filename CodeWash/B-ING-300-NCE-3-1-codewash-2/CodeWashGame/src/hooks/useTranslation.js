import { useContext } from "react";
import { I18nContext } from "../i18n/I18nContext";

/** { t, language, languages, setLanguage } of the game (see i18n/I18nProvider.jsx). */
export const useTranslation = () => useContext(I18nContext);
