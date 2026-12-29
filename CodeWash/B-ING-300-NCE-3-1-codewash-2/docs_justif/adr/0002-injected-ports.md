# ADR 0002: input / output behind ports injected as default parameters

- **Status:** Accepted
- **Recorded:** 2026-12-03 (written after the decision, from the project documentation)
- **Applied in:** #11, #12, #15, #20

## Context

The game logic called `Math.random`, `Date`, `localStorage` and `new Audio` directly (79 calls, TD-20): a test could not fix the dice, the date, the save or the sound.

## Decision

One adapter file per kind of I/O in `utils/`. Functions and hooks receive it as a parameter whose default is the real implementation. `src/architecture.test.js` forbids the direct calls.

## Alternatives

- **A React context or an injection container**: more changes and more code, and the existing calls would all have to move. A context may still suit the components when `SkillCard` is split.
- **Mocking the globals in the tests**: works, but leaves the dependencies hidden and the tests fragile.

## Consequences

- Existing calls keep the same signature.
- The dependency is easy to miss, hidden behind the default value.
- The guard is a regular expression and can be bypassed on purpose.
