## What and why

<!-- One refactoring or one fix per pull request. -->

Addresses TD-xx (see `docs_justif/DEBT.md`).

## Safety net

- [ ] Tests that pin the current behaviour were written **before** the change (commit: `...`), and they pass after it without being edited
- [ ] `npm run test:coverage` passes (coverage of the changed code)
- [ ] `npm run lint` has no more errors than before

## Before / after

<!-- Commands of section 2 of DEBT.md, run before and after the change. -->

| Metric | Before | After |
| --- | --- | --- |
| Tests | | |
| Lint (errors / warnings) | | |
| Complexity (max / functions > 20) | | |
| Duplication (8-line window) | | |

## After merging

- [ ] Status of TD-xx updated in `docs_justif/DEBT.md` (and a row added to section 6)
