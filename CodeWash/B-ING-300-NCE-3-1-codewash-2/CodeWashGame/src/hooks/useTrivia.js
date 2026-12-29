// Serves the trivia questions one at a time, loading a new batch when they run out.
// status: "loading" | "ready" | "error". answer(choice) says if it is right and moves on.
import { useState, useEffect } from "react";
import { fetchTriviaQuestions } from "../utils/trivia";

export const useTrivia = (difficulty) => {
  const [questions, setQuestions] = useState([]);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const isEmpty = questions.length === 0;

  useEffect(() => {
    if (!isEmpty) return;
    fetchTriviaQuestions(difficulty).then(setQuestions, () => setFailed(true));
  }, [isEmpty, difficulty, attempt]);

  const answer = (choice) => {
    setQuestions((rest) => rest.slice(1));
    return choice === questions[0].answer;
  };
  const retry = () => {
    setFailed(false);
    setAttempt(attempt + 1);
  };

  const status = failed ? "error" : isEmpty ? "loading" : "ready";
  return { status, question: questions[0], answer, retry };
};
