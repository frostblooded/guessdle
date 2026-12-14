import { expect, test, type Page } from "@playwright/test";
import { GUESS_DATA } from "./roster.ts";
import { findAnswerName, signOutViaMenu, submitGuess } from "./helpers.ts";

// The email-link flow is in email-login.spec.ts; elsewhere the test-only login stub signs in
const stubLogin = (
  page: Page,
  data: { email: string; name?: string; admin?: boolean },
): ReturnType<Page["request"]["post"]> =>
  page.request.post("/api/test/login", { data });

test("a signed-out visitor sees a Sign in link, no account menu", async ({
  page,
}) => {
  await page.goto("/g/petdle");
  await expect(page.locator("#signin-link")).toBeVisible();
  await expect(page.locator("#signin-link")).toHaveAttribute("href", "/login");
  await expect(page.locator("#user-menu-button")).toHaveCount(0);
  await expect(page.locator("#logout-button")).toHaveCount(0);
});

test("signing in shows the name and a sign-out control in the account menu", async ({
  page,
}) => {
  await stubLogin(page, { email: "ann@example.test", name: "Ann" });
  await page.goto("/g/petdle");

  await expect(page.locator("#account-name")).toHaveText("Ann");
  await expect(page.locator("#signin-link")).toHaveCount(0);
  await expect(page.locator("#logout-button")).toBeHidden();
  await page.locator("#user-menu-button").click();
  await expect(page.locator("#user-menu-button")).toHaveAttribute(
    "aria-expanded",
    "true",
  );
  await expect(page.locator("#menu-email")).toHaveText("ann@example.test");
  await expect(page.locator("#logout-button")).toBeVisible();
  await expect(page.locator("#admin-link")).toBeHidden();
});

test("the account menu closes on Escape and on an outside click", async ({
  page,
}) => {
  await stubLogin(page, { email: "ann@example.test", name: "Ann" });
  await page.goto("/g/petdle");
  await page.locator("#user-menu-button").click();
  await page.keyboard.press("Escape");
  await expect(page.locator("#user-menu-panel")).toBeHidden();
  await expect(page.locator("#user-menu-button")).toBeFocused();
  await page.locator("#user-menu-button").click();
  await page.locator("h1").click();
  await expect(page.locator("#user-menu-panel")).toBeHidden();
});

test("the session survives a reload", async ({ page }) => {
  await stubLogin(page, { email: "ann@example.test", name: "Ann" });
  await page.goto("/g/petdle");
  await page.reload();

  await expect(page.locator("#account-name")).toHaveText("Ann");
});

test("an admin session is reported as admin by the API", async ({ page }) => {
  await stubLogin(page, { email: "root@example.test", admin: true });
  const me = await (await page.request.get("/api/me")).json();

  // `pending` is the review queue size, which other specs change
  expect(me.user).toMatchObject({
    name: "root@example.test",
    email: "root@example.test",
    admin: true,
    pending: expect.any(Number),
  });
});

test("signing out returns to signed-out and clears the local game", async ({
  page,
  request,
}) => {
  const answer = await findAnswerName(request);
  const wrong = GUESS_DATA.find((pet) => pet.name !== answer)!.name;
  await stubLogin(page, { email: "ann@example.test", name: "Ann" });
  await page.goto("/g/petdle");
  await submitGuess(page, wrong);
  await expect(page.locator(".guess-result-row")).toHaveCount(1);

  await signOutViaMenu(page);

  await expect(page.locator("#signin-link")).toBeVisible();
  await expect(page.locator("#user-menu-button")).toHaveCount(0);
  await expect(page.locator(".guess-result-row")).toHaveCount(0);
  await page.reload();
  await expect(page.locator(".guess-result-row")).toHaveCount(0);
  const me = await (await page.request.get("/api/me")).json();
  expect(me.user).toBeNull();
});

test("a session revoked on the server is signed out on the next load", async ({
  page,
}) => {
  await stubLogin(page, { email: "ann@example.test", name: "Ann" });
  await page.goto("/g/petdle");
  await expect(page.locator("#account-name")).toBeVisible();

  // Same effect as an admin removing the session: the server forgets the cookie
  await page.context().clearCookies();
  await page.reload();

  await expect(page.locator("#signin-link")).toBeVisible();
});

test("mutating requests that are not JSON or come from another origin are refused", async ({
  page,
}) => {
  await page.goto("/g/petdle");
  const text = await page.request.post("/api/games/petdle/grade", {
    headers: { "Content-Type": "text/plain" },
    data: "{}",
  });
  expect(text.status()).toBe(415);
  const foreign = await page.request.post("/api/auth/logout", {
    headers: { Origin: "https://evil.example" },
    data: {},
  });
  expect(foreign.status()).toBe(403);
});

test("Delete my account in Settings signs out and the account is gone", async ({
  page,
}) => {
  const email = `gone-${Math.random().toString(36).slice(2)}@example.test`;
  await stubLogin(page, { email, name: "Gone" });
  await page.goto("/settings");
  await expect(page.locator("#export-data")).toHaveAttribute(
    "href",
    "/api/me/export",
  );
  const exported = await page.request.get("/api/me/export");
  expect((await exported.json()).users[0].email).toBe(email);
  await page.locator("#delete-account").click();
  await page.locator("#confirm-delete-account").click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator("#signin-link")).toBeVisible();
  expect((await page.request.get("/api/me/export")).status()).toBe(401);
});

test("the footer and the sign-in form link the privacy page", async ({
  page,
}) => {
  await page.goto("/login");
  await expect(page.locator("#login-privacy")).toHaveAttribute(
    "href",
    "/privacy",
  );
  await page
    .getByRole("contentinfo")
    .getByRole("link", { name: "Privacy" })
    .click();
  await expect(page).toHaveURL(/\/privacy$/);
  await expect(
    page.getByRole("heading", { name: "Your rights" }),
  ).toBeVisible();
});
