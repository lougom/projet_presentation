# Startup Performance: Loading Screen, Animated WebP, Measurements

Mission: *Improve performances*. This document completes [AUDIO_COMPRESSION.md](AUDIO_COMPRESSION.md) (sounds) with the start-up of the game and the animations.

## What was missing

| Gap | What we did |
| --- | --- |
| No loading screen with a percentage, start-up not measured | `AppLoader` preloads the images and shows a progress bar (`LoadingScreen`); `startupMetrics` records each phase of the start-up |
| No gain on the animations | The 32 animated GIFs (36.9 MB) were converted to animated WebP (13.7 MB) |
| Before / after limited to disk size | Load times measured in headless Chromium with a throttled network (this page) |
| No test | Vitest added, 17 unit tests (preloader, metrics, asset paths) |

## 1. Loading screen with a percentage

- `src/utils/preloader.js` collects every asset path of the game data (`collectAssetUrls`), then loads them with at most 6 requests at the same time (`preloadAssets`) and reports the progress. An asset that fails to load is counted and logged, it never blocks the game (the game already has a fallback, `SafeImage`).
- `src/hooks/useAssetPreload.js` gives the progress to React, `src/components/ui/LoadingScreen.jsx` draws the bar and the percentage, `src/AppLoader.jsx` shows the loading screen, then the game.
- `src/utils/startupMetrics.js` writes four marks in `window.__startupMetrics` (ms since the navigation started):

| Mark | Meaning |
| --- | --- |
| `scriptStart` | the JavaScript is downloaded and starts |
| `loadingShown` | the loading screen is on screen |
| `assetsLoaded` | all preloaded files are loaded |
| `appMounted` | the game screen is displayed, the player can play |

- Images also get `loading="lazy"` and `decoding="async"` (`SafeImage.jsx`).

## 2. GIF to animated WebP

**Why WebP.** The 32 GIFs were 36.9 MB (`items/book.gif` alone: 11.9 MB for a 160x160 icon with 1,650 frames). Animated WebP keeps the transparency, is supported by Chromium and so by Electron (the game targets both), and it is replaced in the code by changing the extension only. We did not take video (MP4 / WebM): the sprites need an alpha channel and `<img>` tags would have to become `<video>`; APNG is lossless but usually bigger than GIF for this kind of content.

**Method.** `scripts/convert-gifs-to-webp.sh` encodes each GIF twice with ffmpeg (`libwebp_anim`), lossy (quality 80) and lossless, and keeps the smaller file. Lossless wins on small pixel-art sprites (axolotls, mobs), lossy on long or large animations (`book`, `axe`, `enderdragon`).

| File | GIF | WebP | Gain |
| --- | --- | --- | --- |
| `items/book` | 12.2 MB | 3.2 MB | -73 % |
| `items/axe` | 2.1 MB | 1.0 MB | -54 % |
| `items/hoe` | 2.1 MB | 0.9 MB | -55 % |
| `mobs/boss/enderdragon` | 1.3 MB | 0.3 MB | -75 % |
| `mobs/axolotl/*` (8 files) | 9.2 MB | 4.2 MB | -49 to -57 % |
| `mobs/hostile/phantom` (smallest gain) | 0.74 MB | 0.58 MB | -22 % |
| **All 32 files** | **36.9 MB** | **13.7 MB** | **-62 %** |

Frame counts are unchanged (1,650 frames for `book`). The full table is printed by the script.

## 3. Measurements

**Method.** `scripts/measure-startup.mjs` serves a `dist/` folder, opens it in headless Chromium with the browser cache disabled, throttles the network through the Chrome DevTools Protocol, and reads `window.__startupMetrics`. Both builds have the *same* loading screen and the same preload list: *before* is the commit that adds the loading screen with the GIFs still in place, *after* is the commit that converts them. Only the animations change, so the difference comes from them.

Median values. 7 runs for local, 3 runs for 50 and 10 Mbps, 1 run for 3 Mbps (it takes almost 2 minutes).

| Network | Data downloaded (before / after) | Loading screen shown | Game ready (before) | Game ready (after) | Gain |
| --- | --- | --- | --- | --- | --- |
| Localhost | 45 MB / 20 MB | about 120 ms | 896 ms | 855 ms | none (-5 %, within the noise) |
| 50 Mbps | 43 MB / 19 MB | about 220 ms | 7.6 s | 3.7 s | **-51 %** |
| 10 Mbps | 41 MB / 18 MB | about 1.2 s | 34.4 s | 16.0 s | **-53 %** |
| 3 Mbps (1 run) | 41 MB / 18 MB | about 1.6 s | 111 s | 50.6 s | **-54 %** |

What it tells us:

- The gain follows the data size. Over a network the game is ready **about twice as fast** (the data is -55 %, the time is -51 % to -54 %).
- On a fast local disk (and so in the Electron app, which loads local files) there is no measurable gain: the cost is the CPU, not the network, and decoding WebP costs about the same as decoding GIF.
- The loading screen appears in 0.1 to 1.6 s whatever the network, so the player always sees a progress bar and not a blank page.

**Limits, to be honest.**

- The loading screen preloads **all** the game images (about 18 MB after the conversion), so on 3 Mbps the player still waits 50 s. A good next step is to preload only what the first screen shows and let the rest load in the background (TD-06 in [DEBT.md](DEBT.md)).
- Throttling is emulated by the browser, not a real network. The 3 Mbps value is a single run.
- We did not measure the packaged Electron app.

## 4. Tests

`npm test` runs Vitest (17 tests):

- `preloader.test.js`: path collection, percentage, progress that grows to 100, failing assets do not block, concurrency limit.
- `startupMetrics.test.js`: marks are rounded, kept once (React StrictMode runs effects twice), returned as a copy.
- `assetsExist.test.js`: every image path in the game data exists in `public/` and none points to a `.gif` anymore, which protects the GIF to WebP migration.

The coverage gives 87 % of the lines of `preloader.js` and `startupMetrics.js` (the browser-only `defaultLoadAsset` is not covered). The tests also found a real bug while they were written: without an `onProgress` callback, `onProgress?.(tracker.step(ok))` never called `step`, so the counters stayed at zero.

## 5. How to reproduce

```bash
cd CodeWashGame
npm install

# After (this branch)
npm run build
node scripts/measure-startup.mjs --dist dist --label after --runs 3 --profiles local,50,10,3

# Before: the commit just before "perf(assets): convert animated GIFs to WebP"
git worktree add ../before-webp <that-commit>
ln -s "$PWD/node_modules" ../before-webp/CodeWashGame/node_modules
(cd ../before-webp/CodeWashGame && npm run build)
node scripts/measure-startup.mjs --dist ../before-webp/CodeWashGame/dist --label before --runs 3 --profiles local,50,10,3

# Convert the GIFs again (if new ones are added)
bash scripts/convert-gifs-to-webp.sh --delete
```

Chromium must be installed (`CHROME=/path/to/chromium` if it is not called `chromium`), Node 22 or newer.
