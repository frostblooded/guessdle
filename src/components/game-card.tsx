import type { ComponentProps, ReactNode } from "react";
import { Link } from "react-router";
import type { GameKind } from "../game/blur.ts";
import { bannerOf, type Banner } from "../game/banner.ts";
import { getJson } from "../lib/api.ts";
import { cn } from "../lib/utils.ts";
import { GameKindLabel } from "./game-kind.tsx";
import { Badge } from "./ui/badge.tsx";

export interface GameCard {
  slug: string;
  name: string;
  description: string;
  cover: string;
  photos: string[];
  entryCount: number;
  kind: GameKind;
}

export const fetchGallery = (): Promise<GameCard[]> =>
  getJson<GameCard[]>("/api/games");

function BannerImage({
  banner,
  className,
}: {
  banner: NonNullable<Banner>;
  className: string;
}) {
  if (banner.kind === "cover") {
    return (
      <img
        className={cn(
          "game-banner aspect-[2/1] w-full object-cover",
          className,
        )}
        src={banner.url}
        alt=""
        loading="lazy"
      />
    );
  }
  return (
    <div
      className={cn(
        "game-banner game-banner-collage grid aspect-[2/1] w-full gap-0.5 bg-border",
        className,
      )}
      style={{
        gridTemplateColumns: `repeat(${banner.columns}, minmax(0, 1fr))`,
      }}
    >
      {banner.tiles.map((src, i) => (
        <img
          key={i}
          className="size-full object-cover"
          src={src}
          alt=""
          loading="lazy"
        />
      ))}
    </div>
  );
}

export function GameCardItem({
  card,
  featured = false,
  corner,
}: {
  card: GameCard;
  featured?: boolean;
  corner?: ReactNode;
}) {
  const banner = bannerOf(card.cover, card.photos);
  return (
    <li
      className={cn(
        "game-card relative",
        featured && "game-card-featured sm:col-span-2 lg:col-span-3",
      )}
    >
      <Link
        to={`/g/${encodeURIComponent(card.slug)}`}
        className={cn(
          "group flex h-full flex-col overflow-hidden rounded-xl bg-card text-card-foreground shadow-lift no-underline transition-[transform,background-color] hover:-translate-y-0.5 hover:bg-muted",
          featured && "lg:flex-row",
        )}
      >
        {banner && (
          <BannerImage banner={banner} className={cn(featured && "lg:w-1/2")} />
        )}
        <div
          className={cn(
            "game-card-body flex flex-1 flex-col gap-2 p-5",
            featured && "lg:justify-center lg:p-8",
          )}
        >
          <h2
            className={cn(
              "flex flex-wrap items-center gap-2 text-heading font-bold",
              corner !== undefined && !banner && "pr-10",
            )}
          >
            {card.name}
            {featured && <Badge variant="default">Original</Badge>}
          </h2>
          {card.description && (
            <p className="line-clamp-3 text-sm text-muted-foreground">
              {card.description}
            </p>
          )}
          <p className="fine-print mt-auto flex flex-wrap items-center gap-x-1.5 text-xs font-normal text-muted-foreground">
            <GameKindLabel kind={card.kind} />
            <span aria-hidden="true">·</span>
            <span>
              {card.entryCount} {card.kind === "quiz" ? "questions" : "entries"}
            </span>
          </p>
        </div>
      </Link>
      {corner !== undefined && (
        <div className="absolute top-2 right-2 z-10" data-overlay>
          {corner}
        </div>
      )}
    </li>
  );
}

export function GameGrid({
  className,
  children,
  ...props
}: ComponentProps<"ul">) {
  return (
    <ul
      className={cn("grid gap-4 sm:grid-cols-2 lg:grid-cols-3", className)}
      {...props}
    >
      {children}
    </ul>
  );
}
