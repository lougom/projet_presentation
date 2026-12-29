# ADR 0005: animations in animated WebP

- **Status:** Accepted
- **Recorded:** 2026-12-03 (written after the decision, from the project documentation)
- **Applied in:** #10

## Context

32 animated GIFs weighed 36.9 MB (TD-06). The sprites need transparency.

## Decision

Animated WebP, keeping for each file the smaller of the lossy (quality 80) and lossless encodings (`scripts/convert-gifs-to-webp.sh`).

## Alternatives

- **Video (MP4 / WebM)**: transparency needed, and every `<img>` would become a `<video>`.
- **APNG**: lossless, usually bigger than GIF for this content.

## Consequences

- 36.9 MB to 13.7 MB, only the extension changes in the code.
- No measurable gain on local files, so in the desktop app. See [STARTUP_PERFORMANCE.md](../STARTUP_PERFORMANCE.md).
