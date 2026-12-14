import { type GameKind } from "./blur.ts";
import { MIN_ENTRIES } from "./limits.ts";

export interface Details {
  slug: string;
  name: string;
  description: string;
  cover: string;
  status: "draft" | "pending" | "approved" | "rejected";
  rejectReason: string;
  skipPeriod: number | null;
  kind: GameKind;
  blurTries: number;
  entryCount: number;
  incompleteCount: number;
  canApprove?: boolean;
}

export function statusNotice(
  d: Pick<Details, "status" | "rejectReason" | "entryCount"> &
    Partial<Pick<Details, "incompleteCount" | "kind">>,
): string {
  const missing = Math.max(0, MIN_ENTRIES - d.entryCount);
  const incomplete = d.incompleteCount ?? 0;
  const paused =
    incomplete > 0
      ? ` Paused: ${incomplete} ${incomplete === 1 ? "entry is" : "entries are"} missing values.`
      : "";
  const needs =
    (missing > 0
      ? d.kind === "quiz"
        ? " It needs a question to be playable."
        : ` It needs ${missing} more ${missing === 1 ? "entry" : "entries"} to be playable.`
      : "") + paused;
  switch (d.status) {
    case "draft":
      return `Draft: only you and admins see it.${needs}`;
    case "pending":
      return `Pending review.${needs}`;
    case "approved":
      return paused.trim();
    case "rejected":
      return `Rejected${d.rejectReason ? `: ${d.rejectReason}` : ""}. Edit it to resubmit.${needs}`;
  }
}

export function erasedBy(
  saved: readonly { id: number; name: string; type: string }[],
  drafts: readonly { id?: number | undefined; type: string }[],
): string[] {
  return saved.flatMap((a) => {
    const draft = drafts.find((d) => d.id === a.id);
    return !draft || draft.type !== a.type ? [a.name] : [];
  });
}
