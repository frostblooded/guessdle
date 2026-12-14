import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from "../components/ui/alert-dialog.tsx";
import { Alert } from "../components/ui/alert.tsx";
import { Button, buttonVariants } from "../components/ui/button.tsx";
import { forgetAllGames } from "../game/game-state.ts";
import { getJson } from "../lib/api.ts";
import { api, errorText } from "../manage-client.ts";

export const gamesWarning = (count: number | undefined): string =>
  count === undefined
    ? "Every game you made is deleted too."
    : count === 0
      ? "You have not made any games."
      : `Your ${count === 1 ? "game is" : `${count} games are`} deleted too, and players lose ${count === 1 ? "it" : "them"}.`;

export function DataSection() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const mine = useQuery({
    queryKey: ["my-games"],
    queryFn: () => getJson<unknown[]>("/api/my-games"),
  });

  const remove = async (): Promise<void> => {
    setBusy(true);
    const reply = await api("DELETE", "/api/me");
    if (reply?.status === 200) {
      forgetAllGames(localStorage);
      location.assign("/");
      return;
    }
    setBusy(false);
    setOpen(false);
    setFailure(errorText(reply));
  };

  return (
    <section
      aria-labelledby="data-heading"
      className="mt-6 rounded-lg border bg-card p-4 sm:p-6"
    >
      <h2 id="data-heading" className="mb-1 text-heading font-bold uppercase">
        Your data
      </h2>
      <p className="text-sm text-muted-foreground">
        What Guessdle keeps about you is on the{" "}
        <Link to="/privacy">Privacy</Link> page.
      </p>
      <div className="mt-4 space-y-6">
        <div className="space-y-2">
          <p className="text-sm">
            A file with everything stored for your account: profile, games,
            playlists, results and friends.
          </p>
          <a
            id="export-data"
            href="/api/me/export"
            download="guessdle-data.json"
            className={buttonVariants({
              variant: "outline",
              className: "no-underline",
            })}
          >
            Download my data
          </a>
        </div>
        <div className="space-y-2 border-t pt-6">
          <p className="text-sm">
            Deletes your account and everything tied to it, right away. This
            cannot be undone.
          </p>
          {failure && (
            <Alert id="delete-account-error" variant="error" role="alert">
              {failure}
            </Alert>
          )}
          <Button
            id="delete-account"
            variant="destructive"
            onClick={() => setOpen(true)}
          >
            Delete my account
          </Button>
        </div>
      </div>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogTitle>Delete your account?</AlertDialogTitle>
          <AlertDialogDescription>
            Your account, playlists, results, friends and pictures are deleted
            for good. {gamesWarning(mine.data?.length)}
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <Button
              id="confirm-delete-account"
              variant="destructive"
              disabled={busy}
              onClick={() => void remove()}
            >
              {busy ? "Deleting…" : "Delete my account"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
