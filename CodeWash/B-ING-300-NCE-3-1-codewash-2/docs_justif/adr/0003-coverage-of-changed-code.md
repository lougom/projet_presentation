# ADR 0003: coverage measured on the changed logic, components left out for now

- **Status:** Accepted
- **Recorded:** 2026-12-03 (written after the decision, from the project documentation)
- **Applied in:** #17, #21

## Context

The code was received untested. A threshold on the whole project would fail because of files nobody touched.

## Decision

`npm run test:coverage` measures the files changed since `origin/main`, in `utils/`, `hooks/`, `constants/` and `i18n/`: 80 % of lines, statements and functions, 70 % of branches.

## Alternatives

- **Global threshold**: blocks every pull request for old code.
- **Include the components now**: `SkillCard` has no test of its own (TD-05).

## Consequences

- The measure is per file: one changed line brings the whole file in.
- Leaving the components out weakens the gate. It is debt: TD-26.
