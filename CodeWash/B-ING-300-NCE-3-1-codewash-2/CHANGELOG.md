# Changelog

What changed between the version we received and the current `main`. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

No version has been tagged yet. The first tag (`git tag v1.0.0 && git push origin v1.0.0`) will build the Windows `.exe` and create a GitHub release (workflow `build-exe.yml`); the entries below then move under that version.

Each entry names its debt item (`TD-xx`, see [docs_justif/DEBT.md](docs_justif/DEBT.md)) and the pull request that merged it.

## [Unreleased]

### For players

- **A working bug report**: description, screenshots, error log and optionally the save, sent to a server or saved as a file (TD-23, #20).
- **A seventh card, Trivia**: answer questions from the Open Trivia Database to fight, with its own levels and bosses. It needs an internet connection (TD-29, see [TRIVIA.md](docs_justif/TRIVIA.md)).
- **The game speaks English and French**, chosen with the language button (TD-24, #21).
- **Saves are kept.** The saved data (`localStorage` keys and format) did not change, and profile 1 still reads the oldest save key (`heroSkills_v23`). Updating does not lose any progress.
- **Loading screen** with a progress bar and a percentage, instead of a blank page while the images load (TD-06, #10).
- **The game is ready about twice as fast** over a network: 3.7 s instead of 7.6 s at 50 Mbps, 16 s instead of 34 s at 10 Mbps (TD-06, #10). Measures in [STARTUP_PERFORMANCE.md](docs_justif/STARTUP_PERFORMANCE.md).
- **Music starts faster** on slow connections: 189 ms instead of 710 ms at 3 Mbps (TD-R1, #3, #7).
- **Sounds that never played now play**: interface sounds and mob sounds (TD-R2, #4).
- **The buttons work again**: settings (gear), cosmetics (sparkles) and menu buttons open their drawer, the carousel arrows move the cards, and the cards no longer move during a fight. The split of `App.jsx` had broken them (TD-03, TD-21, #17).
- **The memory game shuffles fairly**: every order of the cards is now equally likely (the old shuffle favoured some orders) (TD-20, #11).
- **A corrupted save no longer stops the game from starting**: an unreadable saved value falls back to the default, and a browser that refuses to save (private mode, full storage) lets the game run without saving (TD-20, #11).

### Added

- Bug report form, error log of the session, report receiver `scripts/bug-report-server.mjs`, [BUG_REPORT.md](docs_justif/BUG_REPORT.md) (TD-23, #20).
- Trivia game: `TriviaGame.jsx`, `useTrivia.js`, `utils/trivia.js`, [TRIVIA.md](docs_justif/TRIVIA.md), [ADR 0010](docs_justif/adr/0010-trivia-self-contained.md) (TD-29).
- Translation: dictionaries, language menu, lint rule against texts written in components, [TRANSLATION.md](docs_justif/TRANSLATION.md) (TD-24, #21).
- `README.md` at the root, restored and rewritten (TD-25, #22).
- [ARCHITECTURE.md](docs_justif/ARCHITECTURE.md) and [decision records](docs_justif/adr/README.md).
- Test suite: Vitest, run with `npm test`, 343 tests in 37 files on 2026-12-09 (TD-02, #10, #11, #12, #17, #20, #21). It starts with characterization tests that pin the behaviour before each refactoring. See [TESTING_STRATEGY.md](docs_justif/TESTING_STRATEGY.md).
- Coverage gate: `npm run test:coverage` fails when the code changed since `main` is under 80 % of lines (70 % of branches) (TD-02, #17).
- Architecture tests (`src/architecture.test.js`): randomness, clock, storage and audio are only used through their adapter; every source file is reachable from `main.jsx` (TD-20, TD-15, #11, #12, #17).
- Continuous integration `.github/workflows/ci.yml` on every pull request, four blocking jobs: lint and format, build, tests and coverage, static analysis (complexity and duplication ratchet, `npm audit`) (TD-04, #17). See [CONTINUOUS_QUALITY.md](docs_justif/CONTINUOUS_QUALITY.md).
- `npm run check` (lint, build, tests and coverage) and `npm run ci:local` (the CI jobs, run locally, when GitHub does not start them) (#17).
- Prettier (`npm run format`), checked on the files each pull request changes (#17).
- Start-up measurements: `window.__startupMetrics` and `scripts/measure-startup.mjs` (TD-06, #10).
- Scripts: `scripts/convert-gifs-to-webp.sh`, `docs_justif/metrics/complexity.cjs` and `duplication.cjs`, `scripts/quality-ratchet.mjs`.
- Documentation in `docs_justif/`: technical debt register (#9, #13), testing strategy, continuous quality, start-up performance, audio compression and audio paths, [RUNBOOK.md](docs_justif/RUNBOOK.md). Pull request template (`.github/pull_request_template.md`).

### Changed

- Sounds: WAV to MP3 128 kbps, same names and folders, 210 MB to 20.1 MB (TD-R1, #3, #7).
- Animations: the 32 animated GIFs became animated WebP, same names, 36.9 MB to 13.7 MB; images load lazily (TD-06, #10). The whole `public/assets` folder went from 252.7 MB to 39.5 MB.
- `App.jsx` split into hooks (`useBattle`, `useGameState`, `useCarousel`, `usePanels`, …): 1,492 to 706 lines (TD-07 in part, #6, #17).
- Randomness, clock, storage and audio are injected (`utils/random.js`, `clock.js`, `storage.js`, `audio.js`) instead of being called directly from the game logic: 79 direct calls to 0 (TD-20, #11, #12).
- Project folder flattened: `CodeWashGame/CodeWashGame/` became `CodeWashGame/` (TD-12, #8).
- `build-exe.yml` moved to the root `.github/workflows/`, where GitHub reads it. It creates a release only on a version tag, no longer at every push to `main` (TD-04, #17).
- Node 22.12 or newer is needed (Vitest 5).

### Fixed

- The "Jack of All Trades" progress text no longer says "/6 skills" whatever the number of skills.
- On Windows, the architecture test and the complexity script work (TD-27, #24).
- The build: a broken line in `hooks/useBattle.js` stopped `npm run build`, so no game and no `.exe` could be built (TD-01, #10).
- Lint: 10 errors and 2 warnings to 0 and 0 (TD-14, #17).
- Audio files in nested folders (`ui/ui/`, `mob/mob/`) that the code never found (TD-R2, #4).

### Removed

- Dead code: `MenuDrawer_old.jsx`, the empty `BattleLogic.js` and the unused `constants/assets.js`; duplication 5.7 % to 2.7 % (TD-15, #17).
- Audio entries of `gameData.jsx` that pointed to no file (#4).
- macOS leftover files (`._*`, `.DS_Store`) (#1).
- The original `.wav` and `.gif` files. They can be recovered from the Git history.
- `README.md` at the root of the repository, **by mistake**, in #6 (restored in #22, TD-25).

### Known issues

Still open, tracked in [DEBT.md](docs_justif/DEBT.md):

- On a profile switch, the stats and the card border of the previous profile are written over the new one (pinned by `KNOWN ISSUE` tests).
- Missing images: memory card backs of the K-Pop, Pokémon and Spy themes, Spy logo (TD-11).
- `SkillCard.jsx` is still one component of 1,181 lines and cyclomatic complexity 94 (TD-05).
- The trivia game is not linked to the achievements and the collectables, and the "Jack of All Trades" achievement now counts its level too (TD-29).
- The React components are outside the coverage gate (TD-26).
- The screen is stretched when it is not 16:9 (TD-28).
- The exercises (words to read and spell) exist only in English.
- Speech recognition may not work in the desktop app (TD-10).
- The font and two textures are downloaded from third-party sites at each launch (TD-09).
- Known vulnerabilities in the build tools, Electron included (TD-22).

## [0.0.0] - received

The project as it was handed over to us, imported unchanged in commit `eff4633` ("chore: initial import of the project as received"). Baseline measurements of that state: section 2 of [DEBT.md](docs_justif/DEBT.md).
