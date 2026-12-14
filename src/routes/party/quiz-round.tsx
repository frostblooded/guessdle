import { useState } from "react";
import { Button } from "../../components/ui/button.tsx";
import { Card } from "../../components/ui/card.tsx";
import type { LiveRound } from "../../game/party.ts";
import type { QuizQuestion } from "../../game/quiz.ts";
import { Question } from "../play/quiz-play.tsx";

export function QuizRound({
  round,
  question,
  answered,
  onAnswer,
}: {
  round: LiveRound;
  question: QuizQuestion;
  answered: string | null;
  onAnswer: (answer: string) => boolean;
}) {
  const [answer, setAnswer] = useState<string | undefined>(undefined);
  return (
    <section id="round" aria-labelledby="round-title">
      <h2 id="round-title" className="mb-3 text-heading font-bold uppercase">
        Question {round.number}
      </h2>
      <Card
        id="guess-card"
        className="play-card mb-6 flex flex-col gap-4 p-4 sm:p-5"
      >
        {answered === null ? (
          <>
            <Question
              question={question}
              answer={answer}
              onAnswer={setAnswer}
            />
            <Button
              id="quiz-answer"
              className="self-end"
              disabled={answer === undefined || answer.trim() === ""}
              onClick={() => answer !== undefined && onAnswer(answer)}
            >
              Answer
            </Button>
          </>
        ) : (
          <div id="result-banner" aria-live="polite" className="space-y-1">
            <p className="font-bold [overflow-wrap:anywhere]">
              {question.prompt}
            </p>
            <p>
              Your answer: <strong>{answered}</strong>. Waiting for the others
              to answer.
            </p>
          </div>
        )}
      </Card>
    </section>
  );
}
