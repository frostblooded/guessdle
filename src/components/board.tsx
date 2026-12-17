import type { ComponentProps, ReactNode } from "react";
import { correctnessClass } from "../game/correctness.ts";
import type { Hint } from "../game/correctness.ts";
import type { BoardColumn, GradedAttribute } from "../game/game.ts";
import { cn } from "../lib/utils.ts";

export const TILE_COLORS: Record<string, string> = {
  correct: "bg-correct text-correct-foreground [--lift:var(--correct-lift)]",
  "partially-correct":
    "bg-partial text-partial-foreground [--lift:var(--partial-lift)]",
  incorrect:
    "bg-incorrect text-incorrect-foreground [--lift:var(--incorrect-lift)]",
};

export function BoardRow({
  images,
  className,
  style,
  ...props
}: ComponentProps<"div"> & { images: readonly boolean[] }) {
  return (
    <div
      className={cn(
        "row grid gap-1 [--photo:3rem] sm:gap-2 sm:[--photo:4.5rem]",
        className,
      )}
      style={{
        gridTemplateColumns: images
          .map((image) => (image ? "var(--photo)" : "minmax(0, 1fr)"))
          .join(" "),
        ...style,
      }}
      {...props}
    />
  );
}

const tileBase =
  "cell mb-1 flex min-h-12 items-center justify-center rounded-lg px-1 py-1.5 text-center text-xs leading-tight font-bold shadow-lift [overflow-wrap:anywhere] sm:min-h-16 sm:rounded-xl sm:px-2 sm:text-base";

export function TitleTile({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        tileBase,
        "mb-0 min-h-0 py-0 text-xs font-medium text-muted-foreground shadow-none sm:min-h-0 sm:text-sm",
        className,
      )}
      {...props}
    />
  );
}

export function TitleRow({ columns }: { columns: readonly BoardColumn[] }) {
  return (
    <BoardRow
      id="guess-results-titles-row"
      images={columns.map((column) => column.image)}
      aria-hidden="true"
    >
      {columns.map((column, i) => (
        <TitleTile key={i} className="guess-result-title">
          {column.title}
        </TitleTile>
      ))}
    </BoardRow>
  );
}

export function PhotoTile({ src }: { src: string }) {
  return (
    <div className={cn(tileBase, "overflow-hidden bg-card p-0 sm:p-0")}>
      {src && (
        <img
          className="aspect-square size-full object-cover"
          src={src}
          alt=""
        />
      )}
    </div>
  );
}

export function GradeTile({
  grade,
  children,
}: {
  grade: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        tileBase,
        "guess-result-cell font-bold",
        grade,
        TILE_COLORS[grade],
      )}
    >
      {children}
    </div>
  );
}

const HINTS: Record<Hint, { arrow: string; label: string }> = {
  higher: { arrow: "↑", label: "The answer is higher" },
  lower: { arrow: "↓", label: "The answer is lower" },
};

export function HintArrow({ hint }: { hint: Hint }) {
  const { arrow, label } = HINTS[hint];
  return (
    <span
      className="hint ml-1 text-base sm:text-xl"
      data-hint={hint}
      title={label}
    >
      <span aria-hidden="true">{arrow}</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}

export function GuessRow({ row }: { row: GradedAttribute[] }) {
  return (
    <BoardRow
      images={row.map((cell) => cell.image === true)}
      className="guess-result-row animate-in"
    >
      {row.map(({ key, value, correctness, hint, image }) =>
        image ? (
          <PhotoTile key={key} src={value as string} />
        ) : (
          <GradeTile key={key} grade={correctnessClass(correctness)}>
            {Array.isArray(value) ? value.join(", ") : value}
            {hint && <HintArrow hint={hint} />}
          </GradeTile>
        ),
      )}
    </BoardRow>
  );
}
