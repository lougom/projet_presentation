# Audio Paths Fix

## Why

After the WAV to MP3 conversion (see [AUDIO_COMPRESSION.md](AUDIO_COMPRESSION.md)), several sounds still did not play. This was not caused by the conversion: the files were in nested folders (`ui/ui/`, `mob/mob/`) that did not match the paths used in the code. The browser requested a file that did not exist, and the error was silently ignored (`audio.play().catch(() => {})`), so the game just stayed quiet.

| Sound type | Path in the code | Real location of the files (before) |
| --- | --- | --- |
| UI sounds | `assets/sounds/ui/click.mp3` | `assets/sounds/ui/ui/click.mp3` |
| Mob sounds | `assets/sounds/mob/<mob>/hurt.mp3` | `assets/sounds/mob/mob/<mob>/hurt.mp3` |
| Memory game (match / mismatch) | `assets/sounds/match_success.mp3`, `assets/sounds/mismatch.mp3` | files did not exist anywhere |

## What changed

The code paths were already the logical ones, so the **files were moved** instead of changing the code. The double folders are gone.

- `public/assets/sounds/ui/ui/*` moved to `public/assets/sounds/ui/` (8 files).
- `public/assets/sounds/mob/mob/*` moved to `public/assets/sounds/mob/` (one folder per mob, 52 folders).
- Moves were done with `git mv`, so Git keeps the file history (shown as renames).
- `src/utils/soundManager.js` is unchanged: its paths now match the files.
- `src/constants/gameData.jsx`
    - Removed the legacy `audio` entries that matched no file and were used nowhere (`bgm`, `click`, `hit`, `levelup`, `success`, `fail`, `damage`, `faint`).
    - `match` and `mismatch` (used by the memory game in `SkillCard.jsx`) now reuse existing sounds: `ui/successful_hit.mp3` and `ui/fail.mp3`. This is a design choice and can be replaced by dedicated sounds later.

## Verification

- Every `.mp3` path referenced in `src` was checked against `public/`: none is missing.
- `npm run build` passes.
- Not tested by ear in the running game.

## Known remaining limits

- `creaking`, `warden` and `witch` are in `MOB_FOLDER_MAP` but have no sound folder, so they play nothing.
- Many mobs do not have all three of `hurt`, `death` and `say`. The missing ones are ignored without any error, so the game does not crash, but that sound is silent.
