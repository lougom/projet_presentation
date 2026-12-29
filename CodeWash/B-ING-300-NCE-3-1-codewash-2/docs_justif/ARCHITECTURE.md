# Architecture

How the game is organised on `main` (2026-12-03). The reasons behind the main choices are in the [decision records](adr/README.md); what is still wrong is in [DEBT.md](DEBT.md). All paths are relative to `CodeWashGame/`.

## 1. Layers

```mermaid
flowchart TD
    main["main.jsx<br/>language, error log, screen scaling"] --> loader["AppLoader.jsx<br/>loading screen until the images are preloaded"]
    loader --> App["App.jsx<br/>the main screen, orchestrates"]
    App --> components["components/<br/>skills, drawers, modals, profile, ui"]
    App --> hooks["hooks/<br/>state and rules"]
    components --> hooks
    hooks --> utils["utils/<br/>pure game logic"]
    components --> utils
    utils --> constants["constants/<br/>game data"]
    components --> i18n["i18n/<br/>dictionaries, translator"]
    utils --> ports["adapters in utils/<br/>random, clock, storage, audio, preloader, bugReportSender, screenCapture"]
    ports --> world["browser / Electron / network"]
```

## 2. The adapters ("ports")

The game logic does not call the outside world directly. It receives what it needs as a parameter, with the real implementation as the default, and the tests pass a fake.

| Port | Only file allowed to use the API | Fake used in the tests |
| --- | --- | --- |
| Randomness | `utils/random.js` (`Math.random`) | seeded or fixed generator (`test/helpers.js`) |
| Clock | `utils/clock.js` (`Date`) | fixed date, fake timers |
| Storage | `utils/storage.js` (`localStorage`, never throws) | in-memory storage (`test/helpers.js`) |
| Audio | `utils/audio.js` (`new Audio`) | fake audio element (`test/helpers.js`) |
| Network | `utils/preloader.js`, `utils/bugReportSender.js`, `utils/trivia.js` (`fetch`) | fake `fetch`, or a real local receiver |
| Screen capture | `utils/screenCapture.js` | fake browser |

`src/architecture.test.js` fails if another file uses one of these APIs, or if a source file is not reachable from `main.jsx` (dead code). It reads the source with regular expressions: it is a guard rail, not a proof.

Not behind an adapter yet: speech recognition (`hooks/useVoiceRecognition.js`) and the page reload of a profile reset.

## 3. Where the state lives

| State | Where | Saved? |
| --- | --- | --- |
| Profiles, skills, theme, stats | `hooks/useGameState.js` | yes, on every change (`utils/persistence.js`, `utils/skillStorage.js`) |
| Cosmetics (card border) | `hooks/useCosmetics.js` | yes, per profile |
| Language | `i18n/I18nProvider.jsx` | yes, shared by the profiles |
| Phantom cooldown | `components/PhantomEvent.jsx` | yes |
| Fight | `hooks/useBattle.js` | no |
| Mini-games | `components/skills/SkillCard.jsx` (TD-05) | no |
| Bug report form | `hooks/useBugReport.js` | no |
| Trivia questions | `hooks/useTrivia.js` | no |
| Errors of the session (last 200) | `utils/errorLog.js` | no, only sent with a bug report |
| Music and volumes | module singletons of `utils/soundManager.js` | no |

## 4. Where the input / output happens

| I/O | Where |
| --- | --- |
| Save | `localStorage`, through `utils/storage.js` |
| Sounds | `utils/soundManager.js`, through `utils/audio.js` |
| Microphone | `hooks/useVoiceRecognition.js` (`webkitSpeechRecognition`, see TD-10) |
| Bug report | `utils/bugReportSender.js`: HTTP endpoint, else a file and an e-mail, see [BUG_REPORT.md](BUG_REPORT.md) |
| Trivia questions | `utils/trivia.js`: Open Trivia Database, see [TRIVIA.md](TRIVIA.md) |
| Third-party requests | Google Fonts, background textures, fallback logo (TD-09) |
| Desktop shell | `electron/main.cjs`, `electron/preload.cjs` (screen capture for the bug report) |

## 5. Public contracts to keep

- The `localStorage` keys and the JSON they hold, including the old key `heroSkills_v23` read by profile 1: an update must not lose a child's progress.
- The names and folders of the assets in `public/assets/`.
- The name of the desktop artifact, `LevelUpRPG-Portable.exe`.
- The contract of the bug report receiver (`POST /reports`, answer `{"id": "..."}`).
