import { useQueryClient } from "@tanstack/react-query";
import { SaveButton } from "../../components/save-to-playlist.tsx";
import { PartyPopper, Pencil } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link } from "react-router";
import { ReviewButtons } from "../../components/review-buttons.tsx";
import { Alert } from "../../components/ui/alert.tsx";
import { buttonVariants } from "../../components/ui/button.tsx";
import { statusNotice, type Details } from "../../game/editor.ts";
import { MIN_ENTRIES } from "../../game/limits.ts";
import { gameKey, ME_KEY } from "../../lib/api.ts";

export interface StatusView {
  name?: string;
  status?: Details["status"];
  rejectReason?: string;
  canApprove?: boolean;
}

export function PlayStatus({
  slug,
  view,
  quiet = false,
}: {
  slug: string;
  view: StatusView;
  quiet?: boolean;
}) {
  const client = useQueryClient();
  const [error, setError] = useState("");
  const { status } = view;
  const notice =
    status === undefined || quiet
      ? ""
      : statusNotice({
          status,
          rejectReason: view.rejectReason ?? "",
          entryCount: MIN_ENTRIES,
        });

  return (
    <>
      <div className="game-status mb-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-center empty:hidden sm:justify-between sm:text-left">
        {notice && (
          <p
            id="status-notice"
            role="status"
            className="play-status flex-[1_1_18rem] text-sm text-warn"
          >
            {notice}
          </p>
        )}
        {view.canApprove && (
          <span className="play-status flex gap-2">
            <ReviewButtons
              slug={slug}
              name={view.name ?? slug}
              approveId="approve-button"
              rejectId="reject-button"
              onDone={async (review, reason) => {
                setError("");
                client.setQueryData<unknown>(gameKey(slug), (game: unknown) =>
                  typeof game === "object" && game !== null
                    ? {
                        ...game,
                        status: review,
                        rejectReason: reason,
                        canApprove: false,
                      }
                    : game,
                );
                await client.invalidateQueries({ queryKey: ME_KEY });
              }}
              onFail={setError}
            />
          </span>
        )}
      </div>
      <Alert
        id="approve-error"
        variant="error"
        role="alert"
        className="play-status mb-3"
      >
        {error}
      </Alert>
    </>
  );
}

export function GameHead({
  title,
  lede,
  actions,
}: {
  title: ReactNode;
  lede?: ReactNode;
  actions: ReactNode;
}) {
  return (
    <div className="page-head mb-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-x-6">
      <div className="min-w-0 space-y-1 text-center sm:text-left">
        <h1
          id="game-title"
          className="text-page-title font-bold wrap-anywhere uppercase sm:text-game-title"
        >
          {title}
        </h1>
        {lede && <div className="lede text-muted-foreground">{lede}</div>}
      </div>
      <div
        id="game-actions"
        className="flex flex-wrap items-center justify-center gap-2 sm:ml-auto sm:justify-end"
      >
        {actions}
      </div>
    </div>
  );
}

export function PlayActions({
  slug,
  canHost,
  canEdit,
  saveName,
  pastDays,
}: {
  slug: string;
  canHost: boolean;
  canEdit: boolean;
  saveName?: string | undefined;
  pastDays?: ReactNode;
}) {
  const icon = buttonVariants({
    variant: "ghost",
    size: "icon",
    className: "size-11 sm:size-10",
  });
  return (
    <>
      {pastDays}
      {canHost && (
        <Link
          id="party-host-link"
          className={icon}
          aria-label="Host a party"
          title="Host a party"
          to={`/party?host=${encodeURIComponent(slug)}`}
        >
          <PartyPopper aria-hidden="true" />
        </Link>
      )}
      {canEdit && (
        <Link
          id="edit-link"
          className={icon}
          aria-label="Edit game"
          title="Edit game"
          to={`/g/${encodeURIComponent(slug)}/edit`}
        >
          <Pencil aria-hidden="true" />
        </Link>
      )}
      {saveName !== undefined && (
        <SaveButton slug={slug} name={saveName} iconOnly />
      )}
    </>
  );
}
