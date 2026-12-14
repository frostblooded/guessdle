import { describe, expect, it } from "vitest";
import { cn } from "../src/lib/utils.ts";

describe("cn", () => {
  it("keeps a design-system text size next to a text colour", () => {
    expect(cn("text-heading font-bold", "text-success")).toBe(
      "text-heading font-bold text-success",
    );
    expect(cn("text-destructive", "text-page-title")).toBe(
      "text-destructive text-page-title",
    );
  });

  it("lets a later size replace an earlier one", () => {
    expect(cn("text-page-title", "sm:text-game-title", "text-heading")).toBe(
      "sm:text-game-title text-heading",
    );
  });
});
