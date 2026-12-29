#!/usr/bin/env bash
# Convert every animated GIF under public/assets to animated WebP.
# For each file we encode twice (lossy q80 and lossless) and keep the smaller
# one: lossless often wins on small pixel-art sprites, lossy on big images.
# Files are converted in parallel (JOBS, default 4) and each encode has a timeout.
#
# Usage (from the project folder):
#   bash scripts/convert-gifs-to-webp.sh            # keep the .gif files
#   bash scripts/convert-gifs-to-webp.sh --delete   # remove each .gif once converted
# Needs ffmpeg built with libwebp_anim. Prints a before / after table.
set -euo pipefail

ROOT="public/assets"
JOBS="${JOBS:-4}"
DELETE=0
[ "${1:-}" = "--delete" ] && DELETE=1
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
export ROOT DELETE TMP

convert_one() {
  gif="$1"
  out="${gif%.gif}.webp"
  key="$(echo "$gif" | tr '/' '_')"
  timeout 900 ffmpeg -nostdin -v error -y -i "$gif" -c:v libwebp_anim -lossless 0 -quality 80 -loop 0 "$TMP/$key.lossy.webp"
  timeout 900 ffmpeg -nostdin -v error -y -i "$gif" -c:v libwebp_anim -lossless 1 -loop 0 "$TMP/$key.lossless.webp"
  if [ "$(stat -c%s "$TMP/$key.lossy.webp")" -le "$(stat -c%s "$TMP/$key.lossless.webp")" ]; then
    cp "$TMP/$key.lossy.webp" "$out"; mode=lossy
  else
    cp "$TMP/$key.lossless.webp" "$out"; mode=lossless
  fi
  rm -f "$TMP/$key".*.webp
  echo "${gif#"$ROOT"/} $(stat -c%s "$gif") $(stat -c%s "$out") $mode" >> "$TMP/results.txt"
  if [ "$DELETE" = 1 ]; then rm "$gif"; fi
}
export -f convert_one

find "$ROOT" -name '*.gif' -print0 | xargs -0 -n1 -P "$JOBS" bash -c 'convert_one "$0"'

printf '%-48s %11s %11s %6s  %s\n' file gif_bytes webp_bytes gain mode
sort "$TMP/results.txt" | awk '{ printf "%-48s %11d %11d %5d%%  %s\n", $1, $2, $3, ($3-$2)*100/$2, $4; b+=$2; a+=$3 }
  END { printf "%-48s %11d %11d %5d%%\n", "TOTAL", b, a, (a-b)*100/b }'
