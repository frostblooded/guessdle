import type { RefObject } from "react";
import { ConfirmDialog } from "../../components/confirm-dialog.tsx";

export function GiveUpDialog({
  open,
  onOpenChange,
  onConfirm,
  opener,
  party = false,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  opener: RefObject<HTMLButtonElement | null>;
  party?: boolean;
}) {
  return (
    <ConfirmDialog
      id="give-up-dialog"
      open={open}
      onOpenChange={onOpenChange}
      onConfirm={onConfirm}
      opener={opener}
      title="Give up and see the answer?"
      action="Give up"
    >
      {party
        ? "You stop guessing this round and see the answer."
        : "The answer is shown and this try ends. The stats only count your first attempt, so a later win will not change them."}
    </ConfirmDialog>
  );
}
