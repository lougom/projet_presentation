# ADR 0007: Prettier on the changed files only

- **Status:** Accepted
- **Recorded:** 2026-12-03 (written after the decision, from the project documentation)
- **Applied in:** #17

## Context

The code was written in several styles. Reformatting everything at once would conflict with the branches of the whole team.

## Decision

The CI checks the format of the JavaScript files changed by the pull request.

## Alternatives

- **Reformat the whole project in one commit**: conflicts, and a noisy history.

## Consequences

- Styles stay mixed until each file is touched.
- A first change to an old file produces a large formatting diff: commit it separately.
