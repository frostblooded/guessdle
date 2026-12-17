import type { ReactNode } from "react";
import { cn } from "../lib/utils.ts";
import { Correctness } from "../game/correctness.ts";
import { isSkipRow, nameCell, type GradedAttribute } from "../game/game.ts";
import { blurProgress, CELLS } from "../game/blur.ts";

export function BlurView({
  boardUrl,
  tries,
  wrong,
  finished,
  reveal,
  children,
}: {
  boardUrl: (n: number) => string;
  tries: number;
  wrong: number;
  finished: boolean;
  reveal?: string | undefined;
  children?: ReactNode;
}) {
  const { shown, left } = blurProgress(wrong, tries, finished);
  const whole = finished && reveal ? reveal : null;
  const src = whole ?? boardUrl(shown);
  return (
    <div id="blur-view" className="mb-6 flex flex-col items-center gap-3">
      <div className="relative aspect-square w-full max-w-sm overflow-hidden rounded-lg border bg-muted">
        <img
          id="blur-current"
          key={src}
          className="animate-in size-full object-cover"
          src={src}
          alt={
            whole
              ? "The whole image"
              : `The image, ${shown} of ${CELLS} squares clear`
          }
        />
        {children}
      </div>
      <p id="blur-tries" className="text-sm font-normal text-muted-foreground">
        {finished
          ? `${tries} ${tries === 1 ? "try" : "tries"}`
          : `${shown} of ${CELLS} squares clear · ${left} ${left === 1 ? "try" : "tries"} left`}
      </p>
    </div>
  );
}

export function BlurGuesses({ rows }: { rows: readonly GradedAttribute[][] }) {
  return (
    <ol
      id="guess-results-container"
      className="mx-auto flex w-full max-w-md flex-col gap-2"
      aria-label="Your guesses"
    >
      {rows.map((row, i) => {
        const cell = nameCell(row);
        const right = cell.correctness === Correctness.Correct;
        return (
          <li
            key={rows.length - i}
            className="animate-in flex items-center gap-3"
          >
            <span className="guess-number w-16 shrink-0 text-right text-sm font-normal text-muted-foreground">
              Guess {rows.length - i}
            </span>
            <div
              className={cn(
                "guess-result-cell min-w-0 flex-1 rounded-xl px-3 py-2.5 text-center font-bold shadow-lift",
                right
                  ? "correct bg-correct text-correct-foreground [--lift:var(--correct-lift)]"
                  : isSkipRow(row)
                    ? "skipped border border-dashed bg-muted font-normal text-muted-foreground"
                    : "incorrect bg-incorrect text-incorrect-foreground [--lift:var(--incorrect-lift)]",
              )}
            >
              {String(cell.value)}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
