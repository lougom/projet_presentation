# Audio Compression : From WAV to MP3

## Why

The sounds of the game were all in `.wav` (that ain't compressed). The folder `public/assets/sounds` takes up to **201 Mo**, for `bgm` only it took up to **191 Mo** for only 6 background music.

The consiquences:

- Loading in the browser is slower, especially if they have an average internet connection;
- Electron Executable is really heavy;
- Git deposits are slower.

After a conversion in to MP3, the 121 files takes up to **20 Mo** in total, which is about 10 times less, without any audible difference for background music and sound effects.

## Performance comparison

Measured with Chromium (headless), serving the old `.wav` files (commit `d1ee9ab^`) and the new `.mp3` files (commit `d1ee9ab`) from a local server with Range support, browser cache disabled, network throttled through the Chrome DevTools Protocol. Each value is an average over 3 runs.

### Size (exact, from the files)

| | WAV (before) | MP3 (after) | Reduction |
|---|---|---|---|
| Whole `sounds/` folder (121 files) | 210.0 MB | 20.1 MB | **10.5x (-90%)** |
| `bgm/` (6 tracks) | 199.4 MB | 18.1 MB | -91% |
| `mob/` | 9.3 MB | 1.7 MB | -81% |
| `ui/` | 0.75 MB | 0.13 MB | -82% |
| `axolotl/` | 0.50 MB | 0.10 MB | -79% |
| Average BGM track | 33.2 MB | 3.0 MB | -91% |

Duration, sample rate and channels are identical. Only the bitrate changed (1411 kbps PCM -> 128 kbps MP3).

### Time until a background music starts playing

Time between setting `audio.src` and the `playing` event. The browser streams the file with Range requests, so it does not need to download the whole track before starting.

| Network | WAV | MP3 | Gain |
|---|---|---|---|
| Localhost | 33 ms | 26 ms | -21% |
| 50 Mbps | 77 ms | 45 ms | -42% |
| 10 Mbps | 248 ms | 87 ms | -65% |
| 3 Mbps | 710 ms | 189 ms | **-73%** |

### Time to fully download one BGM track (computed from the average size)

| Network | WAV (33.2 MB) | MP3 (3.0 MB) |
|---|---|---|
| 10 Mbps | ~27 s | ~2.4 s |
| 3 Mbps | ~89 s | ~8 s |

Downloading all 6 tracks: ~160 s -> ~15 s at 10 Mbps, ~532 s -> ~48 s at 3 Mbps.

### Sound effects (download + decode, 4 UI sounds)

| Network | WAV | MP3 | Gain |
|---|---|---|---|
| Localhost | 27 ms | 22 ms | -20% |
| 50 Mbps | 64 ms | 45 ms | -29% |
| 10 Mbps | 176 ms | 81 ms | -54% |

Decoding costs the same for both formats (~10 ms). The whole gain comes from the download.

### What it means for the user

- On a slow connection (3 Mbps), the music starts **73% faster** (710 ms -> 189 ms). On an average connection (10 Mbps) it is 65% faster (248 ms -> 87 ms).
- The game downloads about 10 times less data: a full music track takes ~8 s instead of ~89 s at 3 Mbps.
- On a fast connection or in the Electron app (local files) the gain on start-up is smaller (21% to 42%), because there is no network bottleneck.

### How to check the numbers

Sizes can be recomputed from the Git history:

```bash
# Before (WAV)
git ls-tree -r -l d1ee9ab^ -- CodeWashGame/CodeWashGame/public/assets/sounds | awk '{s+=$4} END {print s/1e6 " MB"}'
# After (MP3)
git ls-tree -r -l d1ee9ab -- CodeWashGame/CodeWashGame/public/assets/sounds | awk '{s+=$4} END {print s/1e6 " MB"}'
```

Durations and bitrates of a track can be compared with `ffprobe`:

```bash
ffprobe -v error -show_entries stream=codec_name,sample_rate,channels,bit_rate:format=duration -of csv=p=0 calm1.wav
ffprobe -v error -show_entries stream=codec_name,sample_rate,channels,bit_rate:format=duration -of csv=p=0 calm1.mp3
```

### Conclusion

- The biggest win is **size**: -90% on the repository, the Electron executable and everything a player has to download.
- **Start-up latency** improves clearly on average or slow connections (-65% / -73%), but stays small in absolute terms (under 1 s) because the browser streams the audio. It is almost unchanged on localhost, since there is no network bottleneck.
- Sound effects are tiny files, so the gain per sound is only a few tens of milliseconds.
- Limits: simulated network, one machine, headless browser. Numbers show the order of magnitude, not exact values for every player.

## What changed

- The 121 files `.wav` of `public/assets/sounds/` (`axolotl/`, `bgm/`, `mob/`, `ui/`) have been converted to `.mp3`, **with the same name and the same place**. The only thing that changed is the extension.
- The references `.wav` were replaced by `.mp3` in these following files: 
    - `src/utils/soundManager.js` (music, UI sounds, mob sounds),
    - `src/constants/gameData.jsx` (base game sounds),
    - `src/components/skills/SkillCard.jsx` (axolotl notes),
    - The original `.wav` files have been removed from the repository. They remain recoverable from the Git history.

## How

Tool used: [ffmpeg](https://ffmpeg.org/) with the `libmp3lame` encoder.

```bash
sudo apt install ffmpeg
```

Convert all files (from `CodeWashGame`):

```bash
find public/assets/sounds -name '*.wav' | while read -r f; do
  ffmpeg -nostdin -loglevel error -y -i "\$f" -codec:a libmp3lame -b:a 128k "\${f%.wav}.mp3"
done
```

Update file paths in the codebase:

```bash
sed -i 's/\.wav/.mp3/g' \
  src/constants/gameData.jsx \
  src/utils/soundManager.js \
  src/components/skills/SkillCard.jsx
```

Verify that no references remain:

```bash
grep -rn "\.wav" src
```

## Why MP3 instead of OGG

OGG Vorbis offers a better quality-to-size ratio, but MP3 is universally supported (browsers, Electron) and easier to encode. The extra size savings from OGG didn't justify the risk of compatibility issues.

## Adding a new sound

1. Export or convert it directly to `.mp3` (128 kbps is enough). If a sound feels crackly or distorted, bump it up to `-b:a 192k`.
2. Do not commit new `.wav` files: a single uncompressed music track takes up tens of megabytes.
3. Reference it with the `.mp3` extension in the codebase.

## Notes

- Some paths referenced in the codebase do not match any existing files, even prior to the conversion (for example, `assets/sounds/ui/click`, whose files are located in `ui/ui/`, or legacy sounds in `gameData.jsx`). Some mobs are also missing `hurt`, `death`, or `say` sounds. This issue is unrelated to the conversion.
- If a sound's quality is unsatisfactory, re-convert the original file (recoverable from the Git history) at a higher bitrate.

