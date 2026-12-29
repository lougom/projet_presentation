# Testing Strategy: a Safety Net for the Refactors

Mission: *Testing strategy*. The split of `App.jsx` into hooks (branch `Split_App.jsx`) was merged without a single test or test runner, so nothing proved that the game still behaved the same. This document explains how the refactors are now protected.

## What was missing

| Gap | What we did |
| --- | --- |
| No test runner in `package.json` | Vitest 5 (built on Vite, which the project already uses), plus jsdom and Testing Library to run React hooks |
| The `Split_App.jsx` refactor had no safety net | Characterization tests for the extracted hooks (`useBattle`, `useGameState`, `useCosmetics`, `useLoginTracker`, `useAssetPreload`) and for the utilities; each later refactor was preceded by its tests |
| No single command | `npm test` runs everything; `npm run test:coverage` adds the coverage gate; `npm run check` adds lint and build; GitHub Actions runs them on every pull request |
| No coverage of the changed code | The coverage is measured on the files added or modified since `main`, and the command fails below 80 % of the lines |

## 1. Commands

All commands run from `CodeWashGame/` (Node 22.12 or newer).

| Command | What it does |
| --- | --- |
| `npm test` | Runs the whole suite once: 37 files, 343 tests, about 10 s |
| `npm run test:watch` | Same, and runs the tests again on each save (while coding) |
| `npm run test:coverage` | Whole suite + coverage of the code changed since `origin/main` + thresholds. **This is what the CI runs.** HTML report in `coverage/index.html` |
| `npm run check` | Lint (no warning allowed) + build + `test:coverage`: the local version of the CI |

The *Tests and coverage* job of the CI (`.github/workflows/ci.yml`, at the root of the repository, see [CONTINUOUS_QUALITY.md](CONTINUOUS_QUALITY.md)) runs `npm ci` then `npm run test:coverage` on every pull request and every push to `main`. The HTML coverage report is attached to each run.

## 2. Characterization tests before refactoring

A characterization test does not say what the code *should* do: it records what the code *does today*, including its oddities. It is written **before** the refactor, and the refactor commit must keep it green **without editing it**. If a test has to change, the behaviour changed, and the change is visible in the review.

The history shows the order, one test commit then one refactor commit:

| Test commit | Refactor commit it protects |
| --- | --- |
| `3144c51` test(utils): regression tests for gameUtils, mobDisplayUtils, achievementUtils | `d9f6057` refactor(utils): inject randomness and the clock |
| `921f79c` test(storage): regression tests for skillStorage | `133702c` refactor(storage): inject the storage |
| `d9eac40` test(audio): regression tests for soundManager | `3be50bf` refactor(audio): inject the audio |
| `cb6edee` test(hooks): characterization tests for the hooks extracted from `App.jsx` | the next refactors of these hooks (they were split before any test existed) |
| `4ea61b3` test(app): pin how theme and border changes are counted | `dd04f0e` refactor(app): one counter for theme and border changes, lint at zero |

### Critical flows covered

| Flow | File | Tests | What is pinned |
| --- | --- | --- | --- |
| Fight | `hooks/useBattle.test.js` | 18 | start and leave a fight; miniboss challenge one difficulty harder (max 7); wrong answer = one heart lost, or a full heal of a boss; 10th wrong answer = death, one level lost, fight ends after 2 s; a hit = 12 damage and 20 XP; 5th hit = mob killed, level up, stats and achievements; miniboss killed in one hit; level-20 boss = difficulty +1, first badge, loot shown; Cleaning exempt from badges; Memory ends the fight; the lost level comes back on the next win |
| Save and profiles | `hooks/useGameState.test.js` | 12 | first launch; reload of a save; every change saved; profile switch and rename; parent privileges (level 200, difficulty 7, badges 1-8); reset of a profile |
| Cosmetics | `hooks/useCosmetics.test.js` | 4 | default border, load, save per profile |
| Days played | `hooks/useLoginTracker.test.js` | 4 | today recorded once, old saves without a list, no second entry after midnight |
| Loading screen | `hooks/useAssetPreload.test.js` | 4 | progress, ready, failed assets never block, nothing happens after unmount |
| The whole screen | `App.test.jsx` | 11 | the gear, sparkles and menu buttons open their drawer; the carousel arrows; the cards stay still during a fight; theme and border changes are counted and unlock their achievement. Written against the behaviour before the split, these tests found 6 controls broken by it (TD-03, TD-21) |
| Game rules, saves, sounds | `utils/*.test.js` | 140 | damage, health, XP and level formulas, math and word challenges, save format and migration of old saves, sounds and volumes, preloading, architecture contract |
| Bug report (TD-23) | `utils/bugReport*.test.js`, `errorLog`, `saveExport`, `screenCapture`, `hooks/useBugReport.test.js`, `components/modals/BugReportModal.test.jsx` | 78 | the report is received: the real sender POSTs to the real receiver over HTTP and the test reads the stored files; fallback to a file and an e-mail; error log; save export; screen capture; the form and its three results. See [BUG_REPORT.md](BUG_REPORT.md) |
| Translation (TD-24) | `i18n/*.test.js`, `i18n/I18nProvider.test.jsx`, `App.french.test.jsx`, `utils/persistence.test.js` (language) | 45 | the translator (fallback to English, values, plural rules of each language); the language of the browser, the saved choice; the language menu changes every text at once and saves it; every dictionary has every text, with the same `{values}`, and every name of the game data; the real game screen in French. A lint rule forbids a text written in a component. See [TRANSLATION.md](TRANSLATION.md) |
| Cosmetics drawer | `components/drawers/CosmeticsDrawer.test.jsx` | 9 | characterization tests written before its two grids were merged into one component: themes, the 15 border effects, locked and unlocked, the colour picker |

### Why the tests always give the same result

The game reads randomness, the clock, the storage and the audio through small "ports" (`utils/random.js`, `clock.js`, `storage.js`, `audio.js`). `architecture.test.js` checks that no other file calls `Math.random`, `Date`, `localStorage` or `new Audio`. The tests replace them with a seeded random generator, fake timers, an in-memory storage and a fake audio element (`src/test/helpers.js`).

### Proof that the tests catch a change

Two bugs were injected into `useBattle.js` by hand, then removed:

| Injected bug | Result |
| --- | --- |
| Dying no longer costs a level | 1 test fails |
| A new mob spawns with 1 health point less | 3 tests fail |

### Known issues, pinned on purpose

The tests found two behaviours that look like bugs. Both were already in `App.jsx` before the split, so they are **not** regressions of the refactor. They are pinned by tests named `KNOWN ISSUE`, so a fix will be a visible, deliberate change:

- On a profile switch, the **stats** are not reloaded: the stats of the old profile are written over those of the new one (`useGameState.test.js`).
- On a profile switch, the **border cosmetics** are not reloaded either and are written over those of the new profile (`useCosmetics.test.js`).

## 3. Coverage of the added and modified code

- **What is measured.** `npm run test:coverage` passes `--coverage.changed=origin/main` to Vitest. Only the files added or modified since `main` are measured, so the old code that nobody touched does not hide the result.
- **Scope.** The game logic: `src/utils`, `src/hooks`, `src/constants`, `src/i18n`. The React components are not in it yet (TD-26, see the limits below).
- **Gate.** Thresholds in `vite.config.js`: 80 % of lines, statements and functions, 70 % of branches. Below them, the command and the CI fail.

Result at the top of the stack (`ci/quality-gates`, 21 logic files changed since `main`):

| Lines | Statements | Functions | Branches |
| --- | --- | --- | --- |
| **92.4 %** | 91.7 % | 94.0 % | 82.2 % |

| Folder | Lines |
| --- | --- |
| `hooks` (changed hooks) | 95.2 % (`useGameState`, `useCosmetics`, `useAssetPreload`, `usePanels`, `useLoginTracker`: 100 %; `useCarousel`: 70.7 %, the touch handlers are not tested) |
| `utils` | 90.6 % |
| `constants` | 94.4 % |

The measure is per file, not per line: a file counts as a whole as soon as one line of it changed. `achievementUtils.js` went from 24 % to 90 % once the screen tests unlocked achievements.

## 4. Limits and next steps

- **Components are tested through the screen only.** `App.test.jsx` renders the whole game, but `SkillCard.jsx` (5 mini-games) and `PhantomEvent.jsx` have no test of their own and are outside the coverage scope. Next step: "start a fight from a card, answer, see the damage".
- **Achievements.** `useAchievements` is only tested through two achievements of the screen tests; it needs its own characterization tests before anyone refactors it.
- **Voice recognition** (`useVoiceRecognition`, browser speech API) is not tested.
- **Reset reloads the page** with `window.location.reload()`, which jsdom cannot replace: the reset test checks the storage only. Injecting `reload` like the other ports would fix it.
