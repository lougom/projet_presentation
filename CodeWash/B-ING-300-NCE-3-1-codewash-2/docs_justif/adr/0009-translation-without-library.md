# ADR 0009: translation with JSON dictionaries and no library

- **Status:** Accepted
- **Recorded:** 2026-12-03 (written after the decision, from the project documentation)
- **Applied in:** #21

## Context

The game existed only in English (TD-24), and adding a language meant editing components and game data.

## Decision

One JSON file per language, found automatically; a small translator on top of `Intl.PluralRules`; English as the fallback.

## Alternatives

- **i18next, react-intl, FormatJS**: one more dependency to update and audit, for needs of about 80 lines.

## Consequences

- Adding a language is adding one file, checked by `dictionaries.test.js`.
- All dictionaries are in the bundle. The exercises themselves stay in English. See [TRANSLATION.md](../TRANSLATION.md).
