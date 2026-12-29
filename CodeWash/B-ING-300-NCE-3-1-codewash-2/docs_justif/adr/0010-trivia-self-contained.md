# ADR 0010: the trivia game as a self-contained component, hook and utility

- **Status:** Accepted
- **Recorded:** 2026-12-09
- **Applied in:** `feat/trivia`

## Context

The subject asks for a trivia game that fits beside the existing ones. `SkillCard.jsx` already holds five mini-games in one component of complexity 101 (TD-05), and the CI refuses a change that raises the highest complexity.

## Decision

Three small files, one direction of dependency: `TriviaGame.jsx` (display) uses `useTrivia.js` (the questions, one at a time), which uses `utils/trivia.js` (the API). The game only reports "right" or "wrong"; the fight system, levels and saves are the existing ones, reached through the one answer the other games already give. `SkillCard.jsx` gets a single branch.

The colours of a card per level moved from `SkillCard.jsx` to `utils/levelStyle.js` (with a test), so the new branch did not raise the highest complexity (102 to 94 instead of 101).

## Alternatives

- **Write the game inside `SkillCard.jsx`** like the other five: fastest, but it makes TD-05 worse and breaks the ratchet.
- **A generic "mini-game" framework first**: the right job for the "New game+" mission, too large for a first game.
- **Fetch one question at a time**: simpler, but the API refuses more than one request every 5 seconds, so a fast player would see errors. We ask for 10.

## Consequences

- Changing the API touches one file. Adding a similar game means one component, one hook and one branch.
- The skill count is now 7: the "Jack of All Trades" achievement needs the trivia level too (TD-29).
- The API is the Open Trivia Database, an assumption about "this API" of the subject.
