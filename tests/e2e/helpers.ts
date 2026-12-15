import { expect, type APIRequestContext, type Page } from "@playwright/test";
import { GUESS_DATA } from "./roster.ts";

// The Play page's input and every button are unusable (the game cannot be played)
export async function expectPlayDisabled(page: Page): Promise<void> {
  for (const control of [
    "#new-guess-input",
    "#submit-new-guess-button",
    "#give-up-button",
    "#reset-guesses-button",
    "#reset-button",
  ]) {
    await expect(page.locator(control)).toBeDisabled();
  }
}

// The answer is random per run: guessing the whole roster makes the API reveal it
export async function findAnswerName(
  request: APIRequestContext,
): Promise<string> {
  const response = await request.post("/api/games/petdle/grade", {
    data: { ids: GUESS_DATA.map((pet) => pet.id) },
  });
  return (await response.json()).answer;
}

// Types a name and submits it, waiting until the server has graded it (the input clears)
export async function submitGuess(page: Page, name: string): Promise<void> {
  // The game loads after the page does; the form works once it has
  await expect(page.locator("#loading-state")).toBeHidden();
  await page.locator("#new-guess-input").fill(name);
  await page.locator("#submit-new-guess-button").click();
  await expect(page.locator("#new-guess-input")).toHaveValue("");
}

// Opens the account menu and signs out; the app then returns to Play
export async function signOutViaMenu(page: Page): Promise<void> {
  await page.locator("#user-menu-button").click();
  await page.locator("#logout-button").click();
}

// Clicks Give up and confirms the dialog
export async function giveUp(page: Page): Promise<void> {
  await page.locator("#give-up-button").click();
  await page.locator("#give-up-dialog button[value=confirm]").click();
  await expect(page.locator("#give-up-dialog")).toBeHidden();
}

// Accepts the "Reset today's guesses?" dialog
export async function confirmReset(page: Page): Promise<void> {
  await page.locator("#reset-dialog button[value=confirm]").click();
  await expect(page.locator("#reset-dialog")).toBeHidden();
  // The dialog closes before the reset itself finishes
  await expect(page.locator(".guess-result-row")).toHaveCount(0);
}

// Guesses the answer, then closes the victory stats popup that opens over the page
export async function winGame(page: Page, answer: string): Promise<void> {
  await submitGuess(page, answer);
  await expect(page.locator("#stats-dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#stats-dialog")).toBeHidden();
}
