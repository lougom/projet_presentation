# Technical Debt Register

Living document. Every refactoring PR must reference the debt item it addresses (`TD-xx`), statuses are kept up to date, and any new debt we discover or introduce is added here.

- **Baseline captured:** 2026-11-23 on `main` at commit `9af2abe` (Merge pull request #6, `Split_App.jsx`).
- **Paths:** all paths are relative to the project folder (`CodeWashGame/` on `main` since PR #8; it was `CodeWashGame/CodeWashGame/` when the baseline was captured).
- **Boy scout rule:** when you touch a file, leave it cleaner than you found it, and write the improvement down here.

---

## 1. Map of the codebase

> This map and the baseline describe the project **before** the refactorings. The current organisation is in [ARCHITECTURE.md](ARCHITECTURE.md).

CodeWash is a React 19 + Vite single-page game, packaged as a desktop app with Electron. There is **no backend and no network call to our own services**: everything is client-side. The project has about 7,500 lines of JavaScript in 40 files under `src/` (plus `electron/main.cjs`) and 3 runtime dependencies (`react`, `react-dom`, `lucide-react`).

### 1.1 Dependency diagram

Arrows go from the importer to the imported module (computed from the `import` statements by a small script; `main.jsx` and unused files included).

```mermaid
flowchart TD
    main["main.jsx"] --> App["App.jsx<br/>709 lines, 27 imports"]

    subgraph hooks["hooks/"]
        useGameState["useGameState<br/>(profiles, skills, theme)"]
        useBattle["useBattle<br/>(combat logic)"]
        useVoice["useVoiceRecognition"]
        useAch["useAchievements"]
        useCos["useCosmetics"]
        otherHooks["useAudio, useCarousel,<br/>useFullscreen, usePanels,<br/>useLoginTracker"]
    end

    subgraph components["components/"]
        SkillCard["skills/SkillCard.jsx<br/>778 lines, 5 mini-games"]
        Drawers["drawers/ (Menu, Cosmetics, Settings)"]
        Profile["profile/ProfileCard"]
        Modals["modals/ + ParentalVerificationModal"]
        Phantom["PhantomEvent"]
        UI["ui/ (SafeImage, MobWithAura,<br/>GlobalStyles, toasts)"]
        Actions["actions/ButtonActions (broken)"]
    end

    subgraph utils["utils/"]
        gameUtils["gameUtils<br/>(mobs, challenges)"]
        skillStorage["skillStorage<br/>(localStorage load/save)"]
        soundManager["soundManager<br/>(BGM, SFX)"]
        achievementUtils["achievementUtils"]
        smallUtils["challengeFactory, auraUtils,<br/>mobDisplayUtils"]
    end

    subgraph constants["constants/"]
        gameData["gameData.jsx<br/>(mobs, themes, skills, words)"]
        achievements["achievements.js"]
        appConstants["appConstants.js"]
    end

    App --> hooks
    App --> components
    useGameState --> skillStorage
    useGameState --> gameUtils
    useBattle --> gameUtils
    useBattle --> achievementUtils
    useBattle --> smallUtils
    useAch --> achievementUtils
    skillStorage --> gameUtils
    skillStorage --> achievementUtils
    SkillCard --> gameUtils
    SkillCard --> soundManager
    Drawers --> achievementUtils
    Phantom --> soundManager
    hooks --> soundManager
    achievementUtils --> achievements
    gameUtils --> gameData
    skillStorage --> gameData
    SkillCard --> gameData
    Drawers --> gameData
    Profile --> gameData
```

Most depended-on modules (fan-in): `constants/gameData.jsx` (12 importers), `utils/soundManager.js` (10), `utils/gameUtils.js` (9), `components/ui/SafeImage.jsx` (7). `App.jsx` has the highest fan-out (27 imports). Never imported (dead): `MenuDrawer_old.jsx`, `constants/assets.js`, `components/actions/BattleLogic.js` (empty file).

### 1.2 Where the state lives

| State | Where | Persisted? |
| --- | --- | --- |
| Current profile, profile names, parent status, skills (level, XP, current mobs, difficulty, badges, HP), active theme | `hooks/useGameState.js` (React state), loaded/saved by `utils/skillStorage.js` | `localStorage` (see keys below) |
| Cosmetics (border color / effect) | `hooks/useCosmetics.js` | `localStorage` (`borderColor_p<id>`, `borderEffect_p<id>`) |
| Phantom event cooldown | `components/PhantomEvent.jsx` | `localStorage` (`phantomEvent_lastSpawn_v1`) |
| Battle state (current challenge, battling skill, HP) | `hooks/useBattle.js` (8 `useState`) | No |
| Mini-game state (memory cards, Simon sequence, math input, 16 `useState` in total) | `components/skills/SkillCard.jsx` | No |
| BGM player, SFX volume | module-level singletons in `utils/soundManager.js` | No |

`localStorage` keys: `heroSkills_v23_p<profileId>` (skills, plus a legacy `heroSkills_v23`), `heroProfileNames_v1`, `heroParentStatus_v1`, `currentProfile_v1`, `borderColor_p<id>`, `borderEffect_p<id>`, `phantomEvent_lastSpawn_v1`.

### 1.3 Where the input / output happens

| I/O | Where | Notes |
| --- | --- | --- |
| Storage | `utils/skillStorage.js`, `hooks/useGameState.js`, `hooks/useCosmetics.js`, `components/PhantomEvent.jsx` | `localStorage` only, no backup or export |
| Audio output | `utils/soundManager.js` (BGM, UI, mob sounds), `components/skills/SkillCard.jsx` (axolotl notes, memory game) | 11 `new Audio(...)` calls, errors swallowed by `.catch(() => {})` |
| Speech recognition | `hooks/useVoiceRecognition.js`, `hooks/useBattle.js` | `window.webkitSpeechRecognition` only |
| Network | `src/index.css`, `components/ui/GlobalStyles.jsx` (Google Fonts), `components/skills/SkillCard.jsx` and `components/profile/ProfileCard.jsx` (transparenttextures.com), `App.jsx` (placehold.co fallback logo) | Only third-party requests, no own API |
| Desktop shell | `electron/main.cjs` | `nodeIntegration: false`, `contextIsolation: true`; blocks F12 in packaged mode |
| Assets | `public/assets/` (images, GIFs, sounds), referenced from `constants/gameData.jsx` | 61 MB |

---

## 2. Baseline metrics

Captured **before any refactoring**, on `main` at `9af2abe`. Run every command from the project folder.

| Metric | Baseline | Tool and command |
| --- | --- | --- |
| Test coverage | **0 %**: no test file, no test runner, no `test` script in `package.json` | `find src -name "*.test.*" -o -name "*.spec.*"` (no result) |
| Cyclomatic complexity | 187 functions, mean **4.5**, **12** above 10, **4** above 20, max **107** (`SkillCard`, `SkillCard.jsx:65`) | ESLint `complexity` rule: `node ../docs_justif/metrics/complexity.cjs` |
| Duplication | **6.0 %** of significant lines (8-line window), **9.8 %** (5-line window) | Own script, see note: `node ../docs_justif/metrics/duplication.cjs 8` |
| Lint | **10 errors, 2 warnings** | `npx eslint .` |
| Build | **Fails** (syntax error in `hooks/useBattle.js:64`, see TD-01) | `npm run build` |
| Bundle size (with TD-01 fixed on a copy) | JS **357 KB**, CSS **60 KB** | `npm run build`, size of `dist/assets/*` |
| File sizes | `GlobalStyles.jsx` 1,302 lines, `SkillCard.jsx` 778, `App.jsx` 709, `useBattle.js` 502, `gameData.jsx` 416 | `wc -l` |
| Asset weight | `public/assets` **61 MB**: sounds 20 MB (210 MB before the MP3 conversion), GIFs **35.2 MB**, PNG 4.8 MB, JPG 0.2 MB | `du -sh public/assets/*` |
| Other smells | 28 `console.*` calls, 7 `key={index}`, 3 `eslint-disable` | `grep -rn` on `src/` |

Notes on the tools:

- The duplication number comes from our own simple line-based script ([metrics/duplication.cjs](metrics/duplication.cjs)), not from `jscpd`: installing `jscpd` was not possible in the environment we measured in. It is an order of magnitude; re-measure with the same script and window to compare before and after. Switching to `jscpd` is a good follow-up, but then the baseline must be measured again with it.
- Coverage: Vitest with the `v8` provider now exists (TD-02), see [TESTING_STRATEGY.md](TESTING_STRATEGY.md).
- Since the project has tests, both scripts leave the test files out (`*.test.*`, `src/test/`), so the numbers stay comparable with the baseline.
- Cyclomatic complexity is reported per function by ESLint; React components count as one function, so a big component such as `SkillCard` shows up as a single very high value.

---

## 3. Debt register

**Scales.** *Impact* and *Likelihood* go from 1 to 5; *Risk = Impact x Likelihood* (max 25). *Effort*: XS < 1 h, S < half a day, M 1 to 2 days, L 3 to 5 days. *Priority*: P0 do now, P1 next, P2 planned, P3 when passing by. *Status*: Open, Fix prepared (the change exists locally or on a branch, not merged yet), In review (PR open), Done.

| ID | Location | Smell / issue | Impact | Risk | Effort | Priority | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| TD-01 | `src/hooks/useBattle.js:64` | **The build is broken.** The line reads `const handleSucceExcuse me.ssHit = ...` (bad edit in commit `f6cfef0`). `npm run build` fails, so no app, no Electron build, no release. | The game cannot be built at all | 5 x 5 = **25** | XS | P0 | Done (PR #10) |
| TD-02 | whole project | **No automated tests** and the CI runs neither tests nor lint. Any change can silently break the game. | Every refactoring is blind | 4 x 5 = **20** | L | P0 | Done (PR #10, #11, #12, #17; 328 tests on 2026-12-03, see [TESTING_STRATEGY.md](TESTING_STRATEGY.md)) |
| TD-03 | `src/components/actions/ButtonActions.js`, used in `src/App.jsx:284,291,382,480` | **Broken menu handlers.** `handleMenuToggle` calls `setIsMenuOpen`, `setIsSettingsOpen`, `setIsCosmeticsOpen` which are not defined in the file (5 ESLint `no-undef` errors). Found by static analysis, then reproduced by `src/App.test.jsx`: the gear, the sparkles and the menu button (and the right arrow of the carousel, TD-21) all throw. Before the split (`359f0c8`) each button opened its own drawer. | Clicking these buttons throws a `ReferenceError` instead of opening the menu | 4 x 5 = **20** | S | P0 | Done (PR #14) |
| TD-04 | CI: `.github/workflows/build-exe.yml` | **The workflow never runs.** GitHub only reads workflows from the repository root `.github/`, ours is inside the project folder. It also has no lint / test step and creates a release on every push to `main`. | No CI safety net | 4 x 5 = **20** | S | P1 | Done (PR #17, see [CONTINUOUS_QUALITY.md](CONTINUOUS_QUALITY.md)) |
| TD-05 | `src/components/skills/SkillCard.jsx` | **God component.** 778 lines, one function with cyclomatic complexity **107**, 16 `useState`, 6 `useRef`, and it contains 5 different mini-games (math, reading, writing, memory match, Simon patterns) plus the parental check of the cleaning skill and the audio playback. | Hard to read, test and change; most bugs will land here | 4 x 4 = **16** | L | P1 | Open (on 2026-12-09: 1,181 lines, complexity 94; the card colours per level moved to `utils/levelStyle.js` to make room for the trivia branch) |
| TD-06 | `public/assets/items/`, `mobs/` | **Heavy GIFs.** 35.2 MB of GIFs. `items/book.gif` is 11.9 MB for a 160x160 icon lasting 82 s (1,650 frames); `axe.gif` and `hoe.gif` are 2 MB each; the axolotl GIFs are 1065x678. A test conversion to animated WebP gave -78 % on `book.gif` and `enderdragon.gif`, -60 % on `axe.gif`, -15 % on `axolotl_pink.gif`. No `loading="lazy"` on images. | Slow first load, heavy executable | 3 x 5 = **15** | M | P1 | Done (PR #10, see [STARTUP_PERFORMANCE.md](STARTUP_PERFORMANCE.md)) |
| TD-07 | `src/hooks/useBattle.js`, `src/App.jsx` | **Unfinished refactoring.** Combat logic was extracted to `useBattle` but `App.jsx` is still 709 lines with 27 imports and 6 `react-hooks` ESLint findings (`preserve-manual-memoization` at lines 149 and 172, `exhaustive-deps` at 167 and 190); 6 duplicated blocks between `App.jsx` and `useBattle.js`. | Stale closures and re-render bugs; hard to follow | 3 x 4 = **12** | M | P1 | Partly done (PR #16: the 4 `react-hooks` findings fixed; `App.jsx` is still 725 lines) |
| TD-08 | `src/utils/skillStorage.js` (`loadSkills`, lines 19 to about 130) | **Fragile persistence.** Complexity 31; the same "ensure this field exists" backward-compatibility block is repeated per field; version is only in the key name (`heroSkills_v23`) with an ad hoc legacy fallback; no export or backup. If `localStorage` is cleared the child loses all progress. | Data loss, and migrations get harder at every new field | 4 x 3 = **12** | M | P2 | Open (partly addressed by TD-20: storage behind a port, an unreadable saved value no longer crashes the start-up) |
| TD-09 | `src/index.css`, `src/components/ui/GlobalStyles.jsx`, `SkillCard.jsx`, `ProfileCard.jsx`, `App.jsx` | **Runtime third-party requests** in a children's game: Google Fonts (twice), transparenttextures.com (twice), placehold.co. Offline (Electron, no internet) the font and textures fail; every launch sends the player's IP to third parties. | Privacy, offline failure | 3 x 4 = **12** | S | P2 | Open |
| TD-10 | `src/hooks/useVoiceRecognition.js`, `src/hooks/useBattle.js:477` | **Speech recognition only through `webkitSpeechRecognition`.** Works in Chrome; not in Firefox. In the Electron build it may not work at all (Electron does not provide the Google speech service by default). **To verify**, we have not tested the packaged app. | The reading skill may be unusable on desktop | 4 x 3 = **12** | M | P2 | Open (needs verification) |
| TD-11 | `src/constants/gameData.jsx:189,198,207`, `src/constants/assets.js` | **Broken asset paths.** Memory card backs of the kpop / pokemon / spy themes, the spy logo, and 7 placeholder paths in `assets.js` point to files that do not exist (found by checking every `assets/...` path in `src` against `public/`). | Broken images in the Memory game and on the spy theme | 2 x 5 = **10** | XS | P1 | Partly done (the 7 paths of `assets.js` are gone with TD-15, PR #18; the 5 theme images `kpop/pokemon/spy_memorycard.jpg` and `spy_logo.png` are still missing, and `assetsExist.test.js` does not see them) |
| TD-12 | repository layout | **Nested folder** `CodeWashGame/CodeWashGame/`. | Confusing paths in every doc and command | 2 x 5 = **10** | S | P1 | Done (PR #8, `chore/flatten-nesting`) |
| TD-13 | `src/utils/soundManager.js`, `SkillCard.jsx` | **Sounds recreated at every play** (11 `new Audio(...)`), no preload or pool, errors swallowed by `.catch(() => {})`. `creaking`, `warden`, `witch` have no sound folder and many mobs lack `hurt` / `death` / `say`; the game stays silent without any error. | Latency on repeated sounds, silent failures | 2 x 4 = **8** | M | P2 | Open (partly addressed by TD-20: one audio port, a refused play is handled in one place) |
| TD-14 | `.` (ESLint) | **Lint fails:** 10 errors, 2 warnings (TD-03 and TD-07 account for most; the rest is the `useBattle.js:64` syntax error). | The linter cannot be used as a gate | 2 x 4 = **8** | S | P1 | Done (PR #14, #16) |
| TD-15 | `src/components/drawers/MenuDrawer_old.jsx`, `src/components/actions/BattleLogic.js`, `src/constants/assets.js` | **Dead code.** `MenuDrawer_old.jsx` (231 lines) is imported nowhere and shares 63 duplicated blocks with `MenuDrawer.jsx`; `BattleLogic.js` is an empty file; `assets.js` is imported nowhere. `CosmeticsDrawer.jsx` also duplicates 19 blocks inside itself. | Duplication (6 %), noise, wrong files edited | 2 x 4 = **8** | XS | P1 | Done (PR #18) |
| TD-16 | `src/components/ui/ParentalVerificationModal.jsx:8` | **Parental gate is client-side and trivial.** The expected answer (`'FLOPPY DISK'`) is hard-coded in the source, so a child who opens the source or devtools (F12 is only blocked in the packaged app) can bypass it. It protects progress reset and similar actions. | Weak protection, low severity for a game | 3 x 3 = **9** | M | P3 | Open |
| TD-17 | `src/components/ui/GlobalStyles.jsx` | **1,302 lines of CSS inside a JSX template string** (32 `@keyframes`), next to Tailwind and `src/index.css`. | Hard to maintain, re-injected on render | 2 x 3 = **6** | M | P3 | Open |
| TD-18 | `package.json`, `index.html`, `.github/workflows` | **Inconsistent naming:** package `eliott-rpg-game`, page title `eliott-rpg-game`, product "Level Up RPG", repository CodeWash. | Confusing for users and contributors | 1 x 5 = **5** | XS | P3 | Open |
| TD-19 | whole `src/` | **Small smells:** 28 `console.*` calls, 7 `key={index}`, 3 `eslint-disable`. | Noise in production, subtle list bugs | 1 x 3 = **3** | S | P3 | Open |
| TD-20 | `utils/`, `hooks/`, `SkillCard.jsx`, `PhantomEvent.jsx` (added 2026-11-27) | **Hidden input / output in the game logic.** 79 direct calls to `Math.random`, `Date`, `localStorage` and `new Audio` outside any adapter (measured on `3cfc6b0`). A test cannot fix the dice, the date, the save or the sound, so the logic cannot be tested deterministically. | Blocks TD-02: the rules of the game cannot be pinned by tests | 3 x 5 = **15** | M | P1 | Done (PR #11, #12, #15; 79 calls to 0, enforced by `architecture.test.js`) |
| TD-21 | `src/App.jsx` (carousel), `src/hooks/useCarousel.js` (added 2026-11-28) | **Carousel controls broken by the `App.jsx` split.** The left chevron only starts a drag (`onMouseDown`) and does not move the cards; the right chevron calls the broken `handleMenuToggle` (TD-03); `useCarousel()` is called without `battlingSkillId`, so the cards move during a fight. Before the split (`359f0c8`) all three worked. Reproduced by `src/App.test.jsx`. | The player cannot browse the skills with the arrows, and can lose the fight card mid-battle | 4 x 5 = **20** | S | P0 | Done (PR #14) |
| TD-22 | `package-lock.json` (build tools) (added 2026-11-28) | **Known vulnerabilities in the build tools.** `npm audit`: 1 critical (`tar`) and 20 high, all in the toolchain (`electron`, `electron-builder` and their dependencies, `postcss`), all fixable by `npm audit fix` without a major version. `electron` ends up inside the `.exe`. The runtime dependencies (`react`, `react-dom`, `lucide-react`) have none. | A vulnerable Electron in the shipped desktop app | 3 x 3 = **9** | S | P2 | Open (on 2026-12-03, `npm audit`: 2 critical, 20 high, 9 moderate, 1 low; 0 in the runtime dependencies. Reported by the CI, not blocking yet) |
| TD-23 | `src/components/modals/BugReportModal.jsx`, opened by the bug button of `src/App.jsx` (added 2026-12-03) | **The bug report button does nothing.** The bug button (bottom right of the main screen) opens a modal that only says *"Whoa... That sucks..."*: no form, no screenshot, no save, no error log, and no contact to send anything to. An error that happens on a child's machine never reaches us, and nothing records the errors of a session. | Bugs reach us by word of mouth, without what we need to reproduce them | 3 x 5 = **15** | M | P1 | Done (PR #20, see [BUG_REPORT.md](BUG_REPORT.md)) |
| TD-24 | every component of `src/components/` and `src/App.jsx`, the game data of `src/constants/` (added 2026-12-03) | **The game exists only in English.** About 125 texts of the screens are written in English inside 12 components and `App.jsx` (titles, buttons, tooltips, `alt` and `aria-label`), and 169 names and descriptions inside the game data (skills, themes, badges, achievements, border effects). There is no language choice, and adding a language would mean editing all of these files. The game is for children: a child who does not read English yet cannot read the menus, the instructions of the mini-games or the achievements. | The children the game is for cannot read it alone | 3 x 5 = **15** | M | P1 | Done (PR #21, see [TRANSLATION.md](TRANSLATION.md)) |
| TD-25 | repository root (added 2026-12-03) | **No README.** The README at the root was deleted on 2026-11-18 inside an unrelated commit (`475b007`, a refactoring of `App.jsx`), and the copy left on the branch `docs/readme` still describes the old layout (`CodeWashGame/CodeWashGame`, a workflow GitHub never ran). A newcomer opening the repository sees no description of the game, no command to install, run or test it, and no map of the documentation in `docs_justif/`. | Every newcomer has to ask, or reads the code to find how to start | 2 x 5 = **10** | S | P2 | Done (PR #22) |
| TD-26 | `vite.config.js` (`coverage.include`) (added 2026-12-03) | **The React components are outside the coverage gate.** Only `utils/`, `hooks/`, `constants/` and `i18n/` are measured. `App.jsx` and `components/` (with `SkillCard` and its 5 mini-games) can change without any coverage being asked. This narrows a quality gate, see [ADR 0003](adr/0003-coverage-of-changed-code.md). | Untested changes in the most complex code pass the CI | 3 x 4 = **12** | M | P2 | Open (next step: characterization tests per mini-game with TD-05, then add the components to the scope) |
| TD-27 | `src/architecture.test.js`, `docs_justif/metrics/complexity.cjs` (added 2026-12-03) | **Checks broken on Windows**, the target system of the game: 7 tests fail (paths compared with `/`, built with `\`) and the complexity script crashes (`npx` cannot be started). The CI runs on Linux and does not see it. | A developer on Windows cannot run the checks | 3 x 5 = **15** | XS | P1 | Done (PR #24, `fix/windows-paths`) |
| TD-28 | `src/main.jsx` (`fitToScreen`) (added 2026-12-03) | **Non-uniform scaling.** The 1920x1080 screen is scaled independently in width and height. | The image is stretched on any screen that is not 16:9 | 2 x 4 = **8** | S | P3 | Open |
| TD-29 | `src/utils/trivia.js`, `src/constants/achievements.js` (added 2026-12-09) | **Limits of the trivia game** (see [TRIVIA.md](TRIVIA.md)). (1) It is not linked to the achievements and the collectables of the mini-games (the "New game+" mission). (2) It is the seventh skill, so "Jack of All Trades" (lowest level of all skills) now needs its level too: a player who had a tier loses it until the trivia catches up. (3) It needs the internet and sends the player's address to a third party, like TD-09; the API accepts one request every 5 seconds. (4) The questions are in English only. | A player of the older version sees one achievement go down; the card is unusable offline | 2 x 4 = **8** | M | P2 | Open |

### Resolved items (proof of what refactoring brings)

| ID | What | Before | After | Proof | Status |
| --- | --- | --- | --- | --- | --- |
| TD-R1 | WAV audio (uncompressed) | `sounds/` 210.0 MB; music starts in 710 ms at 3 Mbps; a full music track downloads in about 89 s at 3 Mbps | 20.1 MB; 189 ms (-73 %); about 8 s | [AUDIO_COMPRESSION.md](AUDIO_COMPRESSION.md) (the measured before / after numbers are in the pull request from `perf/compress-audio`, merged in PR #7) | Done (PR #3 and PR #7) |
| TD-R2 | Audio files in nested folders (`ui/ui/`, `mob/mob/`), so sounds did not play | Several sounds silent | Folders match the paths in the code; every referenced `.mp3` checked against `public/` | [AUDIO_PATHS_FIX.md](AUDIO_PATHS_FIX.md) | Done (PR #4) |

---

## 4. Risk matrix

Each cell lists the debt items. Impact goes up, likelihood goes right. Red zone (risk 15 and above): act first.

| Impact \ Likelihood | 1 Rare | 2 Unlikely | 3 Possible | 4 Likely | 5 Almost certain |
| --- | --- | --- | --- | --- | --- |
| **5 Critical** | | | | | **TD-01** |
| **4 High** | | | TD-08, TD-10 | TD-05 | **TD-02, TD-03, TD-04, TD-21** |
| **3 Medium** | | | TD-16, TD-22 | TD-07, TD-09, TD-26 | **TD-06, TD-20, TD-23, TD-24, TD-27** |
| **2 Low** | | | TD-17 | TD-13, TD-14, TD-15, TD-28, TD-29 | TD-11, TD-12, TD-25 |
| **1 Minor** | | | TD-19 | | TD-18 |

---

## 5. Phased attack plan

The order is driven by one idea: **first make the project buildable and safe to change, then refactor the hotspots, then optimise.** Refactoring a 778-line component with no tests and a broken build would be guesswork.

| Phase | Items | Why now | Exit criteria (measured) |
| --- | --- | --- | --- |
| **0. Unblock** (about 1 day) | TD-01 build, TD-03 broken handlers, TD-11 asset paths, TD-12 flatten | Nothing else can be verified while the build fails; these are cheap and high risk | `npm run build` passes; every `assets/...` path in `src` exists |
| **1. Safety net** (about 1 week) | TD-04 CI (build + lint on pull requests), TD-14 lint to 0 errors, TD-15 dead code, TD-02 tests (Vitest + coverage) starting with the pure logic: `gameUtils`, `skillStorage`, `achievementUtils`, `challengeFactory` | Tests and CI must exist before we touch the big files; removing dead code first lowers duplication and noise | Lint 0 errors; CI green; coverage measured and above 30 % on `utils/` |
| **2. Hotspots** (about 1.5 weeks) | TD-05 split `SkillCard` by mini-game, TD-07 finish moving logic from `App.jsx` to hooks, TD-08 versioned storage with migrations | These are the files where bugs and merge conflicts concentrate; tests from phase 1 protect them | Max complexity per function below 20; `SkillCard.jsx` below 300 lines; `App.jsx` below 400 lines |
| **3. Performance and robustness** (about 1 week) | TD-06 GIFs to WebP and lazy loading, TD-13 audio pool, TD-09 self-hosted font and textures, TD-10 verify speech in Electron | User-visible gains; same before/after method as the audio work | `public/assets` and GIF weight re-measured; no third-party request at runtime |
| **4. Polish** (when passing by) | TD-16, TD-17, TD-18, TD-19 | Low risk or low value | Items closed |

Re-measure the baseline (section 2) after each phase and record the new numbers in section 6.

---

## 6. Measurement log

| Date | Commit | Tests / coverage | Complexity (max / >20) | Duplication (8-line) | Lint (errors / warnings) | Build | Note |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-11-23 | `9af2abe` | 0 / 0 % | 107 / 4 | 6.0 % | 10 / 2 | Fails | Baseline |
| 2026-11-28 | `3cfc6b0` (`main`) | 0 / 0 % | 107 / 4 | 6.0 % | 10 / 2 | Fails | After PR #7 and #8, nothing else merged |
| 2026-11-28 | `1eaa29a` (`perf/loading-metrics`) | 17 / 87 % of 2 files | 107 / 5 (1) | 5.8 % | 10 / 3 | OK | TD-01, TD-06 |
| 2026-11-28 | `d9f6057` (`refactor/inject-random-clock`) | 77 | 107 / 5 | 5.8 % | 9 / 3 | OK | TD-20, randomness and clock |
| 2026-11-28 | `133702c` (`refactor/storage-port`) | 113 | 107 / 5 | 5.8 % | 9 / 3 | OK | TD-20, storage |
| 2026-11-28 | `3be50bf` (`refactor/audio-port`) | 140 | 107 / 5 | 5.8 % | 9 / 3 | OK | TD-20, audio |
| 2026-11-28 | `6d475de` (`test/hooks-coverage-ci`) | 182 / 88 % of the changed lines | 107 / 5 | 5.8 % | 9 / 3 | OK | TD-02, hooks tests and coverage gate |
| 2026-11-28 | `92838b6` (`fix/split-regressions`) | 190 | 107 / 5 | 5.7 % | 4 / 3 | OK | TD-03, TD-21 |
| 2026-11-28 | `ffe0f68` (`chore/remove-dead-code`) | 191 | 107 / 5 | 2.7 % | 4 / 3 | OK | TD-15 |
| 2026-11-28 | `dd04f0e` (`refactor/app-callbacks`) | 194 | 107 / 5 | 2.7 % | 0 / 0 | OK | TD-07 (part), TD-14 |
| 2026-11-28 | `ci/quality-gates` | 194 / 92.4 % of the changed lines | 107 / 5 | 2.7 % | 0 / 0 | OK | TD-04; every check is now a CI gate |
| 2026-12-03 | `feat/translation` | 328 / 99.1 % of the changed lines | 101 / 4 | 1.6 % | 0 / 0 | OK | TD-24; measured against `feat/bug-report` (274 tests, 107 / 5, 2.5 %) |
| 2026-12-03 | `ef9fb14` (`main`) | 328 / 88.4 % of the lines of all the logic | 101 / 4 | 1.6 % | 0 / 0 | OK | PR #19 to #22 merged; CI green on GitHub. The Windows fix of TD-27 merged the same day (PR #24) |
| 2026-12-09 | `feat/trivia` | 343 / 95 % of the changed lines | 94 / 4 | 1.5 % | 0 / 0 | OK | TD-29; measured against `main` (328 tests, 101 / 4, 1.6 %) |

(1) Not a new complex function: on `main`, `useBattle.js` cannot be parsed (TD-01), so ESLint skips it and its most complex function (24) is missing from the count. Once the build is fixed it is counted.

All rows of 2026-11-28 were measured the same day, each commit in its own `git worktree`, with the commands of section 2 (test files left out) plus `npx vitest run` and `npm run build`.

### 6.1 One pull request per refactoring

Each refactoring lives on its own branch and gets its own pull request, which names its debt item. The branches are stacked: each one starts from the previous one, so they are merged in this order.

| Branch | Debt item | Tests written before the change | Before | After |
| --- | --- | --- | --- | --- |
| `perf/loading-metrics` | TD-01, TD-06 | (performance work, measured instead, see [STARTUP_PERFORMANCE.md](STARTUP_PERFORMANCE.md)) | build fails; GIFs 36.9 MB; no loading screen | build OK; animated WebP 13.7 MB; ready about 2x faster at 3 to 50 Mbps |
| `refactor/inject-random-clock` | TD-20 | `3144c51` test(utils) | direct I/O calls: 79; tests: 17 | 41; 77 |
| `refactor/storage-port` | TD-20 (and part of TD-08) | `921f79c` test(storage) | direct I/O calls: 41; tests: 77 | 11 (`localStorage` only in `utils/storage.js`); 113 |
| `refactor/audio-port` | TD-20 (and part of TD-13) | `d9eac40` test(audio) | direct I/O calls: 11; tests: 113 | 0; 140 |
| `test/hooks-coverage-ci` | TD-02 | (tests only) | tests: 140; hooks covered: 0 % | 182; changed code 88 % of lines; CI runs the tests |
| `fix/split-regressions` | TD-03, TD-21 | screen tests in `src/App.test.jsx`, written against the behaviour before the split; 6 of them fail without the fixes | broken controls: 6; lint errors: 9 | 0; 4 |
| `chore/remove-dead-code` | TD-15 | dead-module rule in `architecture.test.js` (it listed the 3 files) | duplication: 5.7 %; source files: 49 | 2.7 %; 46 |
| `refactor/app-callbacks` | TD-07 (react-hooks findings), TD-14 | `4ea61b3` test(app) | lint: 4 errors, 3 warnings | 0, 0 |
| `ci/quality-gates` | TD-04 | (pipeline) | CI: tests only | 4 blocking jobs: lint and format, build, tests and coverage, static analysis |

"Direct I/O calls" counts the lines that call `Math.random`, `Date.now`, `new Date`, `localStorage` or `new Audio` outside the four adapters (`utils/random.js`, `clock.js`, `storage.js`, `audio.js`), comments left out. `architecture.test.js` keeps it at 0. Over these refactorings the bundle went from 367,960 to 368,135 bytes of JavaScript (+0.05 %) and the maximum complexity did not move: the refactorings were about testability, not about the hotspots of phase 2.

---

## 7. How to use this register

1. **Before a refactoring**, find or create the `TD-xx` item. If it does not exist, add it with its location, impact, risk, effort and priority.
2. **In the PR**, write "Addresses TD-xx" and paste the before / after numbers (reuse the commands from section 2). The pull request template (`.github/pull_request_template.md`) asks for both.
3. **After merging**, set the status to Done and add a row to section 6 (and to 6.1 for a refactoring).
4. A refactoring that cannot be linked to an item here is a refactoring we will have trouble justifying.
5. Use this table to create the first GitHub issues: one issue per item, titled `TD-xx: <issue>`, labelled with its priority.
