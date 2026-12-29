import React, { useState } from "react";
import { Languages } from "lucide-react";
import { useTranslation } from "../../hooks/useTranslation";

/**
 * Button of the main screen that opens the list of languages. The list comes from the
 * dictionaries in src/i18n/locales: a new file adds a line here by itself.
 * The chosen language is used at once and saved.
 */
const LanguageMenu = ({ style, onToggle = () => {} }) => {
  const { t, language, languages, setLanguage } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  const toggle = () => {
    setIsOpen(!isOpen);
    onToggle();
  };
  const choose = (code) => {
    setLanguage(code);
    toggle();
  };

  return (
    <div className="absolute z-40" style={style}>
      <button
        type="button"
        onClick={toggle}
        aria-label={t("language.choose")}
        aria-expanded={isOpen}
        title={t("language.choose")}
        className="bg-stone-800/90 text-white p-3 rounded-lg border-2 border-stone-600 hover:bg-stone-700 transition-all shadow-lg flex items-center gap-2"
      >
        <Languages size={48} className="text-sky-400" />
        <span className="text-3xl font-bold uppercase">{language}</span>
      </button>
      {isOpen && (
        <ul className="mt-2 bg-stone-900/95 border-2 border-stone-600 rounded-lg shadow-2xl overflow-hidden min-w-[220px]">
          {languages.map(({ code, name }) => (
            <li key={code}>
              <button
                type="button"
                lang={code}
                aria-pressed={code === language}
                onClick={() => choose(code)}
                className={`w-full text-left px-5 py-3 text-2xl transition-colors ${code === language ? "bg-yellow-400 text-black font-bold" : "text-white hover:bg-stone-700"}`}
              >
                {name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default LanguageMenu;
