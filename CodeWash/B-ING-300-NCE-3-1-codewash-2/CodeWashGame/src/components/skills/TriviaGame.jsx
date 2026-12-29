import React from "react";
import { useTrivia } from "../../hooks/useTrivia";
import { useTranslation } from "../../hooks/useTranslation";

// The trivia mini-game. It only reports each answer through `onResult(true | false)`.
const TriviaGame = ({ difficulty, onResult }) => {
  const { t } = useTranslation();
  const { status, question, answer, retry } = useTrivia(difficulty);

  if (status === "loading") {
    return (
      <p className="w-full text-center text-gray-400 animate-pulse">
        {t("battle.triviaLoading")}
      </p>
    );
  }

  if (status === "error") {
    return (
      <div className="w-full flex flex-col items-center gap-3">
        <p className="text-center text-red-400">{t("battle.triviaError")}</p>
        <button
          onClick={retry}
          className="bg-blue-600 hover:bg-blue-500 text-white text-xl font-bold py-2 px-6 rounded shadow-[0_4px_0_#1e40af] active:shadow-none active:translate-y-[4px] transition-all"
        >
          {t("battle.retry")}
        </button>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col gap-2">
      <div className="bg-black/40 rounded border-2 border-[#555] p-2 text-center text-white font-bold leading-tight">
        {question.question}
      </div>
      {question.choices.map((choice) => (
        <button
          key={choice}
          onClick={() => onResult(answer(choice))}
          className="bg-stone-700 hover:bg-stone-600 text-white text-sm font-bold py-2 px-2 rounded border-2 border-stone-500 transition-colors"
        >
          {choice}
        </button>
      ))}
    </div>
  );
};

export default TriviaGame;
