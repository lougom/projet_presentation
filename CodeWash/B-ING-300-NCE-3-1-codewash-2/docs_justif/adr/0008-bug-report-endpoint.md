# ADR 0008: bug reports sent to our own endpoint, with a file fallback

- **Status:** Accepted
- **Recorded:** 2026-12-03 (written after the decision, from the project documentation)
- **Applied in:** #20

## Context

The bug button did nothing (TD-23). The players are children, the game has no server, and the classroom may have no internet.

## Decision

POST the report to a configurable endpoint. If there is none or it fails, save the report as a file and prepare an e-mail.

## Alternatives

- **`mailto:` only**: no attachments.
- **SMTP or a ticket API from the game**: the secret would be readable in the shipped code.
- **A third-party form service**: sends children's data to a third party.

## Consequences

- No secret in the game; the receiver can change without rebuilding it, its URL cannot.
- The receiver has no authentication nor rate limit: it needs a reverse proxy in production. See [BUG_REPORT.md](../BUG_REPORT.md).
