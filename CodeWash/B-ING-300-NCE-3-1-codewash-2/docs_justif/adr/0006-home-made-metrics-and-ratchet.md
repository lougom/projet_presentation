# ADR 0006: simple home-made metrics, used as a ratchet

- **Status:** Accepted
- **Recorded:** 2026-12-03 (written after the decision, from the project documentation)
- **Applied in:** #9, #17

## Context

We needed a complexity and duplication baseline, and a gate that does not fail because of the old hotspots. The repository is private: CodeQL and SonarCloud were not available for free.

## Decision

Complexity from the ESLint `complexity` rule, duplication from a line-window script (`docs_justif/metrics/`). The CI fails if a pull request makes the highest complexity, the number of functions above 20 or the duplication worse than its base branch.

## Alternatives

- **jscpd**: could not be installed where the baseline was measured. Switching means measuring the baseline again.

## Consequences

- The numbers are orders of magnitude, comparable only with the same script.
- The ratchet prevents getting worse, it does not force improving.
