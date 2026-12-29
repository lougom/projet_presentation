# Translation

The game speaks English and French, and a language is added by adding one file. This closes TD-24 of [DEBT.md](DEBT.md): before, every text was written in English inside the components and the game data, and there was no language choice.

## 1. For the player

- The game starts in the language of the computer (browser or system language) when it has it, else in English.
- The language button at the top of the main screen (after the sparkles) shows the current language (`EN`, `FR`) and opens the list of languages, each written in its own language ("Français").
- A choice changes every text at once, without reloading, and is remembered on this computer. It is shared by the 3 profiles (key `language_v1` in the storage).

## 2. How it works

| Piece | File | Role |
| --- | --- | --- |
| Dictionaries | `src/i18n/locales/en.json`, `fr.json` | One file per language. A text is found by its key, a path in the JSON: `settings.title` |
| Translator | `src/i18n/translate.js` | `t(key, values)`: the text of the language, else the English text, else the key itself. A missing text shows up on screen, it never crashes the game |
| Languages | `src/i18n/languages.js` | Finds the dictionaries by itself (`import.meta.glob`), lists the languages, picks the starting language |
| Provider | `src/i18n/I18nProvider.jsx`, mounted in `main.jsx` | Holds the current language, saves a new choice, sets `<html lang>` (screen readers read with the right voice) |
| Hook | `src/hooks/useTranslation.js` | `const { t, language, languages, setLanguage } = useTranslation()` in any component |
| Game data | `src/i18n/gameText.js` | Names of skills, themes, badges, achievements, border effects, auras |
| Menu | `src/components/ui/LanguageMenu.jsx` | The language button |

### Texts with values and plurals

For example:

```json
"levelReached": "LEVEL {level} REACHED!",
"cards": { "one": "{count} card", "other": "{count} cards" }
```

`t("loot.levelReached", { level: 20 })` gives `LEVEL 20 REACHED!`. A text with forms is chosen with `{ count }` and the plural rules of the language (`Intl.PluralRules`): in French 0 is singular, in English it is plural. Languages with more forms (Polish: `one`, `few`, `many`, `other`) just add them.

### Two kinds of texts

- **Texts of the screens** (titles, buttons, tooltips, messages): English is in `en.json`, the reference. Every other language has the same keys.
- **Texts of the game data** (skill "Redstone", badge "Stone", achievement "Speed Demon"): their English stays next to the data in `src/constants/` (the game logic uses these objects), and the other languages translate them by id under `data`:

```json
"data": {
  "skills": { "math": { "name": "Maths", "actionName": "Calculer !" } },
  "badges": { "Stone": "Pierre" },
  "achievements": { "speed_demon": { "name": "Éclair", "description": "..." } }
}
```

The helpers of `gameText.js` read them with the English of the data as fallback: `skillText(t, skill, "actionName")`.

### Errors of the game logic

Code outside the components does not translate: it returns a key and its values, and the component shows it. Example: `validateDescription` of the bug report returns `{ key: "bugReport.errors.tooLong", params: { max: 2000 } }`, the modal shows `t(error.key, error.params)`. Loot boxes keep the id of the skill and of the reward, not a sentence.

## 3. Add a language

1. Copy `src/i18n/locales/fr.json` to `<code>.json`, `<code>` being the two-letter code of the language (`de.json`, `es.json`).
2. Translate every text, and `language.name` (the name of the language in itself: "Deutsch"). Keep the `{values}` as they are; they may move in the sentence.
3. `npm test`. The test `src/i18n/dictionaries.test.js` checks the new file without any new test: every text of `en.json` is there with the same `{values}`, every name of the game data is there, no key is unknown (a typo), no text is empty. It names each missing key.
4. Look at the screens in the new language (`npm run dev`, language button): long words can overflow a button.

No code changes: the menu lists the new language by itself, and the browser language picks it.

## 4. Add or change a text

- New text on a screen: add the key to `en.json` and to every other dictionary, then `t("section.key")` in the component. Forgetting a language fails `dictionaries.test.js`.
- A text written in a component fails the lint (`npm run lint`, and the CI): a rule of `eslint.config.js` forbids words in JSX and literal `title`, `alt`, `aria-label` and `placeholder`. Numbers, punctuation and spaces are allowed.
- New skill, badge, achievement or border effect: its English goes in `src/constants/` as before; `dictionaries.test.js` then asks for its translation in every other language.

## 5. How it is tested

| Test | What it pins |
| --- | --- |
| `i18n/translate.test.js` (8) | fallback to English, then to the key; values; plural rules of each language |
| `i18n/languages.test.js` (7) | the list of languages; starting language: saved choice, then browser (`fr-BE` is `fr`), then English |
| `i18n/gameText.test.js` (10) | every helper of the game data, in English, in French, and in a language that translates nothing |
| `i18n/dictionaries.test.js` (8) | completeness of every dictionary, as described in section 3 |
| `i18n/I18nProvider.test.jsx` (8) | the provider and the language menu: choice applied at once, saved, `<html lang>`; unknown language refused |
| `App.french.test.jsx` (2) | the real game screen in French, then back to English through the menu |
| `utils/persistence.test.js` (2) | the saved language |

Proof that the completeness test catches a mistake: removing `data.badges.Star` and `settings.music` from `fr.json`, dropping `{level}` from a text, adding a key `setings.title` and a border effect that does not exist made 5 of its 8 tests fail, each naming the faulty key.

The components that existed before keep their tests in English: without a provider, `useTranslation` gives English.

## 6. Choices

- **No library** (i18next, react-intl, FormatJS). What the game needs (lookup, fallback, values, plurals) is about 80 lines (`translate.js` and `languages.js`) on top of `Intl.PluralRules`, which every browser and Electron have. One dependency less to update and audit (TD-22), and the bundle grows only by the dictionaries.
- **JSON files, one per language**: a translator edits them without touching code, and adding one is adding a file (`import.meta.glob`).
- **English as fallback**: a text not yet translated is shown in English instead of an empty space or a crash.
- **Proper nouns are not translated**: names of creatures and bosses (Zombie, Ender Dragon), brands (Minecraft, Pokemon, K-Pop Demon Hunters), and words of these worlds that have no translation (Redstone, Netherite).
- **Typed words follow the language**: the word to type to delete a profile is `DELETE` in English and `EFFACER` in French; the answer of the parent question (a floppy disk) is `FLOPPY DISK` and `DISQUETTE`.

## 7. Limits

- **The exercises stay in English.** The words to read and to spell (`src/constants/gameData.jsx`) and the speech recognition (`en-US`) are the content of the game, not its interface: translating them means new word lists per language and per difficulty, and a recognition language that follows the choice. This is the next step.
- **The bug report itself** (the JSON and the e-mail body) stays in English: it is read by the developers. The form is translated.
- **The window title** (`<title>` of `index.html`) is not translated.
- **All dictionaries are in the bundle**: this branch adds 17 kB of JavaScript (6.6 kB gzipped), most of it the French dictionary. With many languages, they should be loaded on demand.
- **Checked by the tests, not by eye on every screen**: French texts are often longer than English; a button can overflow on a small screen.

## 8. Before / after

Measured against `feat/bug-report`, the branch this one starts from.

| | Before | After |
| --- | --- | --- |
| Languages | 1 (English) | 2 (English, French) |
| Texts written in the components | about 125, in 12 components and `App.jsx` | 0 (lint rule) |
| Game data texts translatable | 0 of 169 | 169 of 169 |
| Files to edit to add a language | all of the above | 1 (a new dictionary) |
| Tests | 274 | 328 (coverage of the changed code: 99.1 % of lines, 94.5 % of branches) |
| Highest complexity / functions above 20 | 107 / 5 | 101 / 4 (`SkillCard`: its texts moved into helpers) |
| Duplication (8 lines) | 2.5 % | 1.6 % (the two grids of the cosmetics drawer merged into one component, tests first) |
| JavaScript bundle | 379,098 bytes | 396,259 bytes (+4.5 %, mostly the French dictionary) |
