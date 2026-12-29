// Trivia questions from the Open Trivia Database. Only this file knows the API (docs_justif/TRIVIA.md).
import { shuffle, systemRandom } from "./random";

const QUESTIONS_PER_REQUEST = 10;
const level = (difficulty) =>
  difficulty <= 2 ? "easy" : difficulty <= 5 ? "medium" : "hard";

// Returns [{ question, choices, answer }] for a game difficulty (1 to 7). Throws if the API fails.
export const fetchTriviaQuestions = async (difficulty) => {
  const url = `https://opentdb.com/api.php?amount=${QUESTIONS_PER_REQUEST}&type=multiple&difficulty=${level(difficulty)}&encode=url3986`;
  const response = await fetch(url);
  const json = await response.json();
  if (json.response_code !== 0) throw new Error("Trivia API failed");
  return json.results.map((item) => {
    const answer = decodeURIComponent(item.correct_answer);
    const wrong = item.incorrect_answers.map(decodeURIComponent);
    return {
      question: decodeURIComponent(item.question),
      choices: shuffle([answer, ...wrong], systemRandom),
      answer,
    };
  });
};
