import type { RefObject } from "react";
import { ConfirmDialog } from "../../components/confirm-dialog.tsx";

export function ResetDialog({
  open,
  onOpenChange,
  onConfirm,
  opener,
  past,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  opener: RefObject<HTMLButtonElement | null>;
  past: boolean;
}) {
  return (
    <ConfirmDialog
      id="reset-dialog"
      open={open}
      onOpenChange={onOpenChange}
      onConfirm={onConfirm}
      opener={opener}
      title={past ? "Reset this day's guesses?" : "Reset today's guesses?"}
      action="Reset"
    >
      The answer stays the same; you start with a fresh board. The stats only
      count your first attempt, so winning again will not change them.
    </ConfirmDialog>
  );
}
