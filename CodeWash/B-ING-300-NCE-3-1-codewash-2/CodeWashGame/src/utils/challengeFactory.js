import {
  generateMathProblem,
  getReadingWord,
  getWordForDifficulty,
} from "./gameUtils";
import { systemRandom } from "./random";

export const generateChallenge = (type, diff, random = systemRandom) => {
  // Math: Use difficulty-based problem generation
  if (type === "math") {
    return generateMathProblem(diff, random);
  }
  // Patterns: Simon Says - no challenge data needed, handled in SkillCard
  if (type === "patterns") {
    return { type: "patterns", question: "Simon Says!", answer: "WIN" };
  }
  // Reading: Use difficulty-based word selection
  if (type === "reading") {
    const word = getReadingWord(diff, random);
    return { type, question: word, answer: word };
  }
  // Writing: Use difficulty-based word selection from comprehensive index
  if (type === "writing") {
    const wordData = getWordForDifficulty(diff, random);
    // Use displayName in uppercase for the answer (handles multi-word items with spaces)
    const answer = wordData.displayName.toUpperCase();
    return {
      type,
      question: "Spell it!",
      answer,
      images: [wordData.image],
      displayName: wordData.displayName,
    };
  }
  // Memory: No specific challenge data, handled in SkillCard
  if (type === "memory")
    return { type: "memory", question: "Find Pairs!", answer: "WIN" };
  // Trivia: the questions come from the API, loaded by the game itself (components/skills/TriviaGame.jsx)
  if (type === "trivia")
    return { type: "trivia", question: "Trivia!", answer: "WIN" };
  // Cleaning: Manual task
  return { type: "manual", question: "Task Complete?", answer: "yes" };
};
