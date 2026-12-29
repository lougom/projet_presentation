# ADR 0001: Vitest as the test runner

- **Status:** Accepted
- **Recorded:** 2026-12-03 (written after the decision, from the project documentation)
- **Applied in:** #10, #17

## Context

The project was received without any test. It is built with Vite (`rolldown-vite`), in ES modules and JSX.

## Decision

Vitest, with jsdom and Testing Library for the hooks and the screens. Pure logic runs in the `node` environment.

## Alternatives

- **Jest**: needs Babel or an ESM configuration in addition to the Vite one.

## Consequences

- The tests reuse the Vite configuration.
- Vitest 5 needs Node 22.12 or newer.
- No end-to-end test in a real browser yet.
