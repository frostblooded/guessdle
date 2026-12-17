import type { ComponentProps, ReactNode } from "react";
import { cn } from "../lib/utils.ts";

export function PageHead({
  title,
  titleId,
  lede,
  actions,
  centered = false,
}: {
  title: ReactNode;
  titleId?: string;
  lede?: ReactNode;
  actions?: ReactNode;
  centered?: boolean;
}) {
  return (
    <div
      className={cn(
        "page-head band-head flex flex-wrap items-end justify-between gap-x-4 gap-y-3",
        centered && "flex-col items-center text-center sm:pt-6",
      )}
    >
      <div className={cn("min-w-0 space-y-2", !centered && "flex-[1_1_12rem]")}>
        <h1 id={titleId} className="text-page-title font-bold wrap-anywhere">
          {title}
        </h1>
        {lede && <div className="lede text-muted-foreground">{lede}</div>}
      </div>
      {actions && (
        <div
          className={cn(
            "flex shrink-0 flex-wrap items-center gap-2",
            centered && "justify-center",
          )}
        >
          {actions}
        </div>
      )}
    </div>
  );
}

export function EmptyState({ className, ...props }: ComponentProps<"p">) {
  return (
    <p
      className={cn(
        "empty-state rounded-xl border-2 border-dashed px-4 py-10 text-center text-sm text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}

export function MessageCard({
  className,
  ...props
}: ComponentProps<"section">) {
  return (
    <section
      className={cn(
        "auth-card mx-auto flex max-w-md flex-col items-center gap-4 rounded-xl bg-card p-6 shadow-lift text-center sm:p-8",
        className,
      )}
      {...props}
    />
  );
}
