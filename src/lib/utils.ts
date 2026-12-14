import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

const TYPE_STYLES = ["game-title", "page-title", "heading"] as const;

const merge = extendTailwindMerge({
  extend: { classGroups: { "font-size": [{ text: [...TYPE_STYLES] }] } },
});

export function cn(...inputs: ClassValue[]): string {
  return merge(clsx(inputs));
}
