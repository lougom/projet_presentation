# Trivia

The seventh skill of the game: a question with four choices, from the [Open Trivia Database](https://opentdb.com/api_config.php). A right answer hits the monster, a wrong one costs a heart (a boss heals), like Math.

> **Assumption.** The subject links "this API" without naming it in the copy we have. We used the Open Trivia Database, the usual free trivia API. To use another one, only `src/utils/trivia.js` changes (section 3).

## 1. For the player

- A new card, **Bookshelf** ("Bibliothèque" in French), after Patterns. It has levels, XP, difficulty and bosses like the other combat skills.
- The game asks 10 questions at a time. The difficulty of the card (1 to 7) chooses the level of the questions: 1-2 easy, 3-5 medium, 6-7 hard.
- Without a connection, the card says no question could be loaded and offers **Retry**. The rest of the game is not affected.
- The questions are in English (the API has no other language), like the other exercises.

## 2. How it is built

Three small files, each knowing only the one below it:

```
components/skills/TriviaGame.jsx   draws the question and the choices, reports onResult(true | false)
        └── hooks/useTrivia.js     serves the questions one at a time, loads the next batch by itself
                └── utils/trivia.js    the address, the answer format, the network call (the only file that knows the API)
```

`TriviaGame` knows nothing about fights, levels or achievements. `SkillCard.jsx` is the only place that plugs it in: one branch that shows `TriviaGame` for the skill `trivia` and turns `onResult` into the same answer the other games give (`"WIN"` or `"WRONG"`). From there the existing fight system does the rest.

The tests replace `fetch` with a fake, so they never reach the internet. `architecture.test.js` lists `utils/trivia.js` among the files allowed to call `fetch`.

## 3. How to change it

| I want to... | I change |
| --- | --- |
| Use another API, or another address | `src/utils/trivia.js` only: the URL and the parsing. Keep returning `{ question, choices, answer }`. |
| Ask more or fewer questions at a time | `QUESTIONS_PER_REQUEST` in `src/utils/trivia.js` (the API allows 1 request every 5 seconds per address, so keep batches) |
| Change which difficulty asks which level | `level` in `src/utils/trivia.js` |
| Change the look | `src/components/skills/TriviaGame.jsx` |
| Change the name, the colour or the icon of the card | the `trivia` line of `SKILL_DATA` in `src/constants/gameData.jsx`, and `data.skills.trivia` in each dictionary |

### Adding another game later

The skill list is data (`SKILL_DATA`), and a card only needs: an entry in `SKILL_DATA`, a challenge type in `utils/challengeFactory.js`, its translations (`dictionaries.test.js` fails until they exist), and one branch in `SkillCard.jsx` that shows its component. The component reports each answer as right or wrong. This is what the Trivia does.

## 4. What is not done

Tracked as TD-29 in [DEBT.md](DEBT.md): not linked to achievements and collectables, needs a connection and sends the player's address to a third party, questions in English only.

## 5. Tests

| File | What is pinned |
| --- | --- |
| `components/skills/TriviaGame.test.jsx` | the whole game with a fake API: loading, question, right and wrong answer, error and retry (it also covers `useTrivia.js` and `trivia.js`) |
| `utils/levelStyle.test.js` | the card colours per level (moved out of `SkillCard.jsx`, see ADR 0010) |
