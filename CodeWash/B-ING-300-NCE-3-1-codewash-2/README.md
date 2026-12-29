# CodeWash: Level Up RPG

An educational role-playing game for children, in a pixel / Minecraft style. Each skill (reading, math, spelling, memory, patterns, and a real-life task: cleaning) is a card. Practising it fights a monster, earns experience, levels, badges and achievements.

It runs in the browser, and as a portable Windows desktop app (Electron).

![Main screen: one card per skill](CodeWashGame/screenshots/image1.png)
![A fight: read the word aloud to hit the monster](CodeWashGame/screenshots/image2.png)

## What the game does

- **7 skills, each with its own mini-game**: Reading (read the word aloud, speech recognition), Math (solve the sum), Writing (spell the word), Memory (find the pairs), Patterns (repeat the sequence), Trivia (answer a question, see [TRIVIA.md](docs_justif/TRIVIA.md)), Cleaning (a real task, confirmed by a parent).
- **Fights**: a right answer hits the monster, a wrong one costs a heart. A boss every 20 levels gives a badge (Wood to Obsidian, then Legendary).
- **19 achievements**, **4 themes** and **15 border effects** to unlock.
- **3 profiles**, saved on the computer. A **parent check** confirms the real-life tasks and unlocks the parent privileges; deleting the progress of a profile asks to type a word.
- A **phantom** crosses the screen from time to time: catching it gives a level.
- **Bug report**: the bug button sends a description, screenshots, the error log and (optionally) the save. See [BUG_REPORT.md](docs_justif/BUG_REPORT.md).
- **English and French**, chosen with the language button. Adding a language means adding one file. See [TRANSLATION.md](docs_justif/TRANSLATION.md).

## Quick start

You need [Node.js](https://nodejs.org/) 22.12 or newer (the CI uses 22) and npm. Every command runs in the `CodeWashGame/` folder.

```bash
cd CodeWashGame
npm ci          # install the exact versions of package-lock.json
npm run dev     # play in the browser: open the address it prints
npm test        # 343 tests, about 10 s
```

Reading needs a browser with speech recognition (Chromium-based: Chrome, Edge). Without a microphone, "Skip / Manual Success" passes the word.

### All commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Runs the game in the browser, reloads on each save |
| `npm run build` / `npm run preview` | Builds the web version into `dist/` / serves that build |
| `npm test` / `npm run test:watch` | Runs the tests once / again on each save |
| `npm run test:coverage` | Tests plus the coverage of the code changed since `main` (fails under the thresholds) |
| `npm run lint` | ESLint |
| `npm run format` / `npm run format:check` | Prettier: format / check the files given |
| `npm run check` | Lint, build and coverage: what the CI checks, run before opening a pull request |
| `npm run quality:ratchet -- <base folder>` | Compares complexity and duplication with another checkout (see [CONTINUOUS_QUALITY.md](docs_justif/CONTINUOUS_QUALITY.md)) |
| `npm run ci:local -- <branch> <base>` | Runs the whole CI of a branch locally, when GitHub does not start it |
| `npm run electron:dev` | Builds, then opens the desktop app |
| `npm run electron:build` | Builds the portable Windows app: `release/LevelUpRPG-Portable.exe` |
| `npm run bug-report:server` | Starts the small server that receives the bug reports (port 8787) |

### Configuration

The only settings are the contact of the bug reports, read when the game is built. Copy `CodeWashGame/.env.example` to `.env.local` and fill it in. Without it, the reports are saved as a file on the player's computer. See [BUG_REPORT.md](docs_justif/BUG_REPORT.md), section 4.

## How the code is organised

```
.
├── .github/workflows/
│   ├── ci.yml             checks every pull request (see "Contributing")
│   └── build-exe.yml      builds the Windows .exe; a tag v* also publishes a GitHub release
├── CodeWashGame/          the game
│   ├── src/
│   │   ├── main.jsx       entry point: language, loading screen, then App.jsx
│   │   ├── App.jsx        the main screen: carousel of cards, drawers, overlays
│   │   ├── components/    what is drawn: skills/ (cards and mini-games), drawers/, modals/, profile/, ui/
│   │   ├── hooks/         the state and the rules: useGameState (profiles, save), useBattle (fights), ...
│   │   ├── utils/         pure game logic, and the adapters to the outside world
│   │   ├── constants/     game data: skills, themes, monsters, words, achievements, border effects
│   │   ├── i18n/          translation: dictionaries (locales/*.json) and the translator
│   │   └── test/          fakes shared by the tests
│   ├── public/assets/     images, sounds, animations
│   ├── electron/          desktop app: main.cjs, preload.cjs
│   └── scripts/           CI tools, measurements, bug report receiver
└── docs_justif/           documentation (see below)
```

The game logic never touches the outside world directly. Randomness, the clock, the storage, the audio, the network and the screen capture go through small adapters in `utils/` (`random.js`, `clock.js`, `storage.js`, `audio.js`, `preloader.js` and `bugReportSender.js`, `screenCapture.js`). The hooks receive them as parameters, so the tests replace them with fakes. `src/architecture.test.js` fails if another file calls these APIs, or if a file is no longer used.

## Documentation

| Document | Read it to... |
| --- | --- |
| [ARCHITECTURE.md](docs_justif/ARCHITECTURE.md), [decision records](docs_justif/adr/README.md) | understand how the code is organised, and why |
| [DEBT.md](docs_justif/DEBT.md) | know what is wrong with the code, how risky it is, and in which order we fix it (items `TD-xx`) |
| [TESTING_STRATEGY.md](docs_justif/TESTING_STRATEGY.md) | understand the tests: what is covered, how, and what is not |
| [CONTINUOUS_QUALITY.md](docs_justif/CONTINUOUS_QUALITY.md) | understand the CI and its blocking gates |
| [STARTUP_PERFORMANCE.md](docs_justif/STARTUP_PERFORMANCE.md), [AUDIO_COMPRESSION.md](docs_justif/AUDIO_COMPRESSION.md), [AUDIO_PATHS_FIX.md](docs_justif/AUDIO_PATHS_FIX.md) | see how the start-up and the weight of the assets were measured and improved |
| [BUG_REPORT.md](docs_justif/BUG_REPORT.md) | use, configure and receive the bug reports |
| [TRANSLATION.md](docs_justif/TRANSLATION.md) | add a language or a text |
| [TRIVIA.md](docs_justif/TRIVIA.md) | change the trivia game or its API, or add a game like it |
| [RUNBOOK.md](docs_justif/RUNBOOK.md) | know what to do when something breaks during a school day |
| [CHANGELOG.md](CHANGELOG.md) | see what changed since the version we received |
| [MICROPHONE_FEATURE.md](CodeWashGame/docs/MICROPHONE_FEATURE.md) | understand the speech recognition of the reading game |
| [Project_Launch.md](docs_justif/Project_Launch.md) | read the first description of the project, written when we received it |

## Contributing

1. Start from an up-to-date `main`, on a branch named `feat/...`, `fix/...`, `refactor/...`, `test/...`, `perf/...`, `docs/...` or `chore/...`.
2. One pull request per change, naming the debt item it addresses (`TD-xx` in [DEBT.md](docs_justif/DEBT.md)). If it is new debt, add it to the register first.
3. Before refactoring code, write the tests that pin what it does today (characterization tests), in their own commit.
4. Commits follow [Conventional Commits](https://www.conventionalcommits.org/): `feat(i18n): ...`, `fix: ...`, `docs: ...`.
5. Run `npm run check` before opening the pull request. The CI blocks the merge when:
   - ESLint reports an error or a warning, or a changed file is not formatted with Prettier;
   - the build fails;
   - a test fails, or the changed code is under 80 % of lines or 70 % of branches covered;
   - the highest complexity, the number of functions above complexity 20, or the duplication gets worse than on the base branch;
   - a runtime dependency has a known high vulnerability.
6. To release the desktop app, push a version tag (`git tag v1.0.0 && git push origin v1.0.0`): `build-exe.yml` builds the `.exe` and publishes it as a GitHub release.
