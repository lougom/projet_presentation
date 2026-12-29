# Architecture decision records

Why the project is the way it is. One decision per file: context, decision, alternatives, consequences. A decision that changes gets a new record, and the old one is marked *Superseded by ADR xxxx*.

| Record | Decision |
| --- | --- |
| [ADR 0001](0001-vitest.md) | Vitest as the test runner |
| [ADR 0002](0002-injected-ports.md) | input / output behind ports injected as default parameters |
| [ADR 0003](0003-coverage-of-changed-code.md) | coverage measured on the changed logic, components left out for now |
| [ADR 0004](0004-mp3.md) | sounds in MP3 128 kbps |
| [ADR 0005](0005-animated-webp.md) | animations in animated WebP |
| [ADR 0006](0006-home-made-metrics-and-ratchet.md) | simple home-made metrics, used as a ratchet |
| [ADR 0007](0007-prettier-on-changed-files.md) | Prettier on the changed files only |
| [ADR 0008](0008-bug-report-endpoint.md) | bug reports sent to our own endpoint, with a file fallback |
| [ADR 0009](0009-translation-without-library.md) | translation with JSON dictionaries and no library |
| [ADR 0010](0010-trivia-self-contained.md) | the trivia game as a self-contained component, hook and utility |
