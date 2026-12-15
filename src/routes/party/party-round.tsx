import { endingOf } from "../../game/board.ts";
import { useRef, useState } from "react";
import { Button } from "../../components/ui/button.tsx";
import { Card } from "../../components/ui/card.tsx";
import { findEntryId, SKIP } from "../../game/game.ts";
import type { LiveRound, PartyView } from "../../game/party.ts";
import { GuessForm, useGuessMode } from "../play/guess-form.tsx";
import { SelectList } from "../play/select-list.tsx";
import type { HintKind } from "../../game/free-hint.ts";
import { FreeHintCard } from "../play/free-hint.tsx";
import { AnswerImage, boardOf, PlayResults } from "../play/play-results.tsx";
import { GiveUpDialog } from "../play/give-up-dialog.tsx";
import { ResultBanner } from "../play/result-banner.tsx";
import { guessesWord } from "../play/stats-dialog.tsx";

type Board = NonNullable<LiveRound["yours"]>;

export function PartyRound({
  view,
  round,
  mine,
  onGuess,
  onGiveUp,
  onHint,
  onNotice,
}: {
  view: PartyView;
  round: LiveRound;
  mine: Board;
  onGuess: (entryId: number) => boolean;
  onGiveUp: () => void;
  onHint: (kind: HintKind) => void;
  onNotice: (text: string | null) => void;
}) {
  const [guess, setGuess] = useState("");
  const [givingUp, setGivingUp] = useState(false);
  const giveUpButton = useRef<HTMLButtonElement | null>(null);
  const modes = useGuessMode(view.game.guessMode);
  const ending = endingOf({
    won: mine.solved,
    gaveUp: mine.gaveUp,
    lost: mine.lost,
  });
  const done = ending !== null;
  const listing = modes.selecting && !done;
  const entries = view.game.entries;
  const newestFirst = [...mine.rows].reverse();
  const { tries, wrong, unguessed, names, titles } = boardOf(
    view.game,
    entries,
    mine.rows,
  );

  const submit = (name: string): void => {
    const id = findEntryId(entries, name);
    if (id === null) {
      onNotice("Pick a name from the list.");
      return;
    }
    if (onGuess(id)) {
      onNotice(null);
      setGuess("");
    }
  };

  return (
    <section id="round" aria-labelledby="round-title">
      <h2 id="round-title" className="mb-3 text-heading font-bold uppercase">
        Round {round.number}
      </h2>
      <div id="result-banner" aria-live="polite">
        {ending && mine.answer && (
          <ResultBanner
            result={{
              kind: ending,
              answer: mine.answer.name,
              photo: mine.answer.photo || undefined,
              description: mine.answer.description,
            }}
            roster={entries}
            title={
              mine.solved
                ? `Solved in ${guessesWord(mine.rows.length)}!`
                : mine.lost
                  ? "Out of tries"
                  : "You gave up"
            }
          >
            <span>Waiting for the others to finish.</span>
          </ResultBanner>
        )}
      </div>
      {tries !== null && (
        <AnswerImage
          kind={view.game.kind}
          url={(path, n) =>
            `/api/parties/${encodeURIComponent(view.code)}/${path}/${round.number}/${n}`
          }
          tries={tries}
          wrong={wrong}
          finished={done}
          reveal={done ? mine.answer?.photo : undefined}
        />
      )}
      {!done && (
        <Card
          id="guess-card"
          className="play-card mb-6 flex flex-col gap-4 p-4 sm:p-5"
        >
          <GuessForm
            modes={modes}
            names={names}
            value={guess}
            onChange={setGuess}
            onSubmit={submit}
            onSkip={tries === null ? undefined : () => onGuess(SKIP)}
          />
          <div className="game-actions flex justify-end">
            <Button
              id="give-up-button"
              ref={giveUpButton}
              variant="ghost"
              size="sm"
              onClick={() => setGivingUp(true)}
            >
              Give up
            </Button>
          </div>
          <GiveUpDialog
            party
            open={givingUp}
            onOpenChange={setGivingUp}
            onConfirm={onGiveUp}
            opener={giveUpButton}
          />
        </Card>
      )}
      {titles && !done && (
        <FreeHintCard hint={mine.hint} hints={mine.hints} onTake={onHint} />
      )}
      {listing && <SelectList entries={unguessed} onPick={submit} />}
      {(tries !== null || mine.rows.length > 0) && (
        <div id="board">
          <PlayResults
            rows={newestFirst}
            titles={titles}
            loading={false}
            loadingText=""
            empty={false}
          />
        </div>
      )}
    </section>
  );
}
