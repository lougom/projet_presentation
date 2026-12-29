# Runbook: when something breaks during a school day

For the person on duty. Find the symptom in section 2, apply the action, and write down what happened (section 5). Sections 3 and 4 are the step-by-step procedures the table points to.

The game has **no server**: everything runs on the player's machine (browser or Windows `.exe`), and the progress is saved in that machine's `localStorage`. So there is nothing to restart on our side. Most incidents are local to one machine.

---

## 1. First five minutes

1. **Which build?** The web version (a browser tab) or the desktop app (`LevelUpRPG-Portable.exe`)? Which version (release tag `v*`, or the commit it was built from)?
2. **One child or everybody?** One machine: look at that machine (browser, microphone, saved data). Everybody since an update: suspect the new version, go to [3.1 Go back to the previous version](#31-go-back-to-the-previous-version).
3. **Do not reset anything yet.** A reset or a parent verification **overwrites** the child's progress (see [3.3](#33-reset-a-profile-and-what-not-to-click)). Back up first ([3.2](#32-back-up-and-restore-a-players-progress)).
4. **Collect**: what the child did just before, a screenshot, and if you can open the console (web version: `F12`), its red lines and the value of `window.__startupMetrics`.

---

## 2. Symptom, cause, action

| Symptom | Probable cause | Action |
| --- | --- | --- |
| **White screen**, nothing at all | A JavaScript error at start-up, or the build is broken | Web: `F12` > Console, copy the first red error. `window.__startupMetrics` tells how far the start-up went (no `loadingShown`: the code crashed before the loading screen). If it started after an update: [3.1](#31-go-back-to-the-previous-version). Desktop: `F12` is blocked in the packaged app, reproduce with the web version or `npm run electron:dev` (section 4). |
| **Loading bar stuck** at the same percentage | The preloader waits for a file that never answers. There is **no timeout**: a request that hangs keeps the bar where it is. A file that *fails* does not block (it is counted and skipped). | Reload the page (web) or restart the app. Web: `F12` > Network, look for a request that stays "pending". If it happens on a slow network, it is not stuck but slow: the game preloads about 18 MB of images (50 s at 3 Mbps). |
| **No music, no sound** | Browsers refuse to play sound before the first click or key press (autoplay rule); the volume sliders are at 0; a sound file is missing | Click once anywhere in the game. Check the volumes in the Settings drawer (gear, top left). Volumes are **not saved**: they go back to 30 % (music) and 50 % (effects) at each launch. A missing file plays nothing, with no error message (some mobs have no sound at all: `creaking`, `warden`, `witch`, TD-13). |
| **The microphone does nothing** (Reading skill) | Not a Chromium browser (Firefox has no `webkitSpeechRecognition`); microphone permission refused; wrong input device; no internet (Chrome's speech recognition runs on Google's servers); in the desktop app it may not work at all (TD-10) | Use Chrome or Edge. Allow the microphone (padlock icon left of the address bar). Check the input device in the OS sound settings. The status under the mic button says `Mic permission denied` when the permission is the problem. Spoken words are recognised in **English** (`en-US`). |
| **The game is in another language** | The language follows the computer, or the last choice saved on this machine | Language button at the top of the main screen. In French, the word to type to reset a profile is `EFFACER` and the parent answer is `DISQUETTE`. |
| **A bug report cannot be sent** | No report server is configured, it is unreachable, or it refused the report | Nothing is lost: the report is saved as a `.json` file on the machine, attach it to an e-mail. See sections 4 and 5 of [BUG_REPORT.md](BUG_REPORT.md). |
| **A word read correctly is refused** | The recogniser heard another word (accent, noise). Some homophones are accepted (`SEE`/`SEA`/`C`, `TO`/`TWO`/`TOO`/`2`, see `HOMOPHONES` in `constants/gameData.jsx`), the others are not | Speak closer, in a quieter room. Report the word: it can be added to `HOMOPHONES`. |
| **The progress is gone** | The browser data was cleared, another browser or Windows account is used, the `.exe` runs from another account, or the save is on another machine | The save lives in `localStorage` of **that** browser / app on **that** account. Look for it there ([3.2](#32-back-up-and-restore-a-players-progress)). There is no cloud backup and no export button (TD-08). |
| **A child's levels all jumped to 200** | Someone passed the parent verification on the child's profile: it gives every skill level 200, difficulty 7 and badges 1 to 8, on purpose (parent mode) | Not a bug. Restore a backup if you have one ([3.2](#32-back-up-and-restore-a-players-progress)); otherwise the previous levels are lost. |
| **After switching profile, the stats or the card border look wrong** | Known bug, pinned by tests (`KNOWN ISSUE` in `useGameState.test.js` and `useCosmetics.test.js`): on a profile switch, the stats and the border of the old profile are written over those of the new one | No fix yet. Avoid switching profiles in the middle of a session; restart the game after a switch. |
| **Grey box with 📦 instead of an image** | The image file is missing or failed to load (`SafeImage` fallback) | Known for the memory cards of the K-Pop, Pokémon and Spy themes, and the Spy logo (TD-11): switch to the Minecraft theme. Otherwise report the path (section 5). |
| **The font looks plain, textures missing** | No internet: the VT323 font (Google Fonts) and two background textures are downloaded at each launch (TD-09) | Cosmetic only, the game stays playable. |
| **The image looks stretched** | The game draws a 1920x1080 screen and stretches it to the window, independently in width and height | Use a 16:9 screen, in full screen (button at the top right). |
| **A phantom flies across the screen; a skill gained a level for free** | A feature, not a bug: a phantom shows up every 5 to 10 minutes, and catching it during a fight gives one level to the skill being fought | Nothing to do. |
| **A button does nothing or throws an error** | A regression | Developers: `npm test` (`App.test.jsx` clicks every top-left button and the carousel arrows). [3.1](#31-go-back-to-the-previous-version) if it came with an update. |
| **The CI jobs stop after 3 seconds** (developers) | The GitHub organisation has no Actions minutes left; the code is not involved | Run the checks locally, see [4.2](#42-the-ci-does-not-start). |

---

## 3. Procedures for the person on duty

### 3.1 Go back to the previous version

Every desktop release is a GitHub release created from a tag `v*` (workflow `build-exe.yml`).

1. On GitHub: *Releases*, download `LevelUpRPG-Portable.exe` of the previous tag.
2. Replace the `.exe` on the machine. The progress is not in the `.exe`, it stays.
3. Web version: build the previous tag (section 4) and serve its `dist/` folder.
4. Open an issue for the broken version (section 5).

### 3.2 Back up and restore a player's progress

The progress is a handful of `localStorage` keys (full list in section 1.2 of [DEBT.md](DEBT.md)): `heroSkills_v23_p1` to `_p3` (skills, theme, stats of each profile), `heroProfileNames_v1`, `heroParentStatus_v1`, `currentProfile_v1`, `borderColor_p<id>`, `borderEffect_p<id>`, `phantomEvent_lastSpawn_v1`.

**Web version.** Open the console (`F12` > Console) on the game's page.

Back up (copies everything to the clipboard; paste it into a text file):

```js
copy(JSON.stringify(localStorage))
```

Restore: paste the saved text in place of `PASTE_HERE`, as it is, **without quotes around it** (it is already a valid JavaScript object; quotes would break the `\"` it contains), then reload the page:

```js
Object.entries(PASTE_HERE).forEach(([k, v]) => localStorage.setItem(k, v))
```

**Desktop app.** The developer tools are blocked in the packaged app. Electron keeps the `localStorage` in its user data folder, by default `%APPDATA%\Level Up RPG\Local Storage\` (not checked on the packaged build: look for a folder named after the app in `%APPDATA%`). Close the game, then copy that whole folder to back up, or copy it back to restore.

### 3.3 Reset a profile, and what not to click

- **Reset** (Settings drawer > reset button, then type `DELETE`): erases the progress of the **current profile only**, gives its default name back, removes its parent status, and reloads the game. Irreversible without a backup.
- **Parent verification** (on the profile card): the answer is `FLOPPY DISK`. It turns the current profile into a parent profile: **every skill goes to level 200**. Never do it on a child's profile.
- Back up first ([3.2](#32-back-up-and-restore-a-players-progress)) in both cases.

---

## 4. Procedures for developers

All commands run from `CodeWashGame/`, with Node 22.12 or newer.

### 4.1 Reproduce and check

| Command | Use |
| --- | --- |
| `npm ci` | Install exactly the versions of `package-lock.json` |
| `npm run dev` | Run the game in the browser, with the developer tools |
| `npm run electron:dev` | Build, then open the desktop app **unpackaged**, so `F12` works |
| `npm test` | The whole test suite, about 10 s |
| `npm run check` | Lint, build, tests and coverage: what the CI checks |
| `git checkout v1.2.0 && npm ci && npm run build` | Rebuild an older version (its web files land in `dist/`) |

### 4.2 The CI does not start

If every job of a pull request stops after about 3 seconds with *"recent account payments have failed or your spending limit needs to be increased"*, the organisation has no Actions minutes left. Run the same checks locally and paste the result on the pull request:

```bash
npm run ci:local -- origin/<your-branch> origin/main
```

or register a self-hosted runner (procedure in section 6 of [CONTINUOUS_QUALITY.md](CONTINUOUS_QUALITY.md)). No merge while a check is red.

### 4.3 Ship a fix

1. Branch from `main`, write a test that reproduces the bug (it must fail), fix, `npm run check`.
2. Pull request (the template asks for the debt item and the before / after numbers), review, merge.
3. Release the desktop app: `git tag v1.2.1 && git push origin v1.2.1`. The workflow `build-exe.yml` builds the `.exe` and creates the GitHub release.

---

## 5. After the incident

1. Open a GitHub issue: symptom, build and version, steps to reproduce, console error, screenshot.
2. If it reveals a weakness of the code, add it to [DEBT.md](DEBT.md) (new `TD-xx` item) or update the existing item.
3. If a step of this runbook was wrong or missing, fix this file in the same pull request as the fix.
