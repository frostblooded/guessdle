import { expect, test, type Locator, type Page } from "@playwright/test";

const WCAG_AA = 4.5;

// Contrast ratio of an element's text color on the nearest opaque background behind it
async function contrast(locator: Locator): Promise<number> {
  return locator.evaluate((el: Element): number => {
    const paint = document.createElement("canvas").getContext("2d")!;
    const rgba = (css: string): number[] => {
      paint.clearRect(0, 0, 1, 1);
      paint.fillStyle = css;
      paint.fillRect(0, 0, 1, 1);
      return [...paint.getImageData(0, 0, 1, 1).data];
    };
    const channels = (css: string): number[] => rgba(css).slice(0, 3);
    const luminance = ([r, g, b]: number[]): number => {
      const [lr, lg, lb] = [r, g, b].map((v) => {
        const c = v! / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * lr! + 0.7152 * lg! + 0.0722 * lb!;
    };
    const opaque = (at: Element | null): string => {
      for (; at; at = at.parentElement) {
        const color = getComputedStyle(at).backgroundColor;
        if (rgba(color)[3]! >= 128) {
          return color;
        }
      }
      return getComputedStyle(document.body).backgroundColor;
    };
    const a = luminance(channels(getComputedStyle(el).color));
    const b = luminance(channels(opaque(el)));
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  });
}

const background = (page: Page): Promise<string> =>
  page.evaluate(() => getComputedStyle(document.body).backgroundColor);

const themeButton = (page: Page): Locator => page.locator("#theme-button");

const LIGHT_BG = "rgb(255, 255, 255)";

test.describe("dark OS preference, auto mode", () => {
  test.use({ colorScheme: "dark" });

  test("page is dark and everything is readable", async ({ page }) => {
    await page.goto("/g/petdle");
    expect(await background(page)).not.toBe(LIGHT_BG);
    await expect(themeButton(page)).toHaveAttribute(
      "aria-label",
      "Theme: auto. Click to change.",
    );
    await expect(themeButton(page)).toHaveText("Theme: auto");

    await expect(page.locator("#loading-state")).toBeHidden();
    await page.locator("#new-guess-input").fill("a");
    const option = page.locator("[role=option]").first();
    await expect(option).toBeVisible();

    const checks: Record<string, Locator> = {
      body: page.locator("body"),
      input: page.locator("#new-guess-input"),
      "autocomplete item": option,
      "column title": page.locator(".guess-result-title").first(),
      "nav link": page.locator(".nav a").first(),
      "sign in button": page.locator("#signin-link"),
      "submit button": page.locator("#submit-new-guess-button"),
    };
    for (const [name, locator] of Object.entries(checks)) {
      expect(await contrast(locator), name).toBeGreaterThanOrEqual(WCAG_AA);
    }
  });

  test("explicit light overrides the OS", async ({ page }) => {
    await page.goto("/");
    await themeButton(page).click();
    await expect(themeButton(page)).toHaveAttribute(
      "aria-label",
      "Theme: light. Click to change.",
    );
    await expect(themeButton(page)).toHaveText("Theme: light");
    expect(await background(page)).toBe(LIGHT_BG);
  });
});

test.describe("light OS preference", () => {
  test.use({ colorScheme: "light" });

  test("page is light and everything is readable", async ({ page }) => {
    await page.goto("/g/petdle");
    expect(await background(page)).toBe(LIGHT_BG);
    await expect(page.locator("#loading-state")).toBeHidden();
    await page.locator("#new-guess-input").fill("a");
    await expect(page.locator("[role=option]").first()).toBeVisible();
    for (const selector of [
      "body",
      "#new-guess-input",
      "[role=option]",
      ".guess-result-title",
      ".nav a",
      "#signin-link",
      "#theme-button",
    ]) {
      expect(
        await contrast(page.locator(selector).first()),
        selector,
      ).toBeGreaterThanOrEqual(WCAG_AA);
    }
  });

  test("button cycles auto, light, dark, auto", async ({ page }) => {
    await page.goto("/");
    const modes: string[] = [];
    for (let i = 0; i < 4; i++) {
      modes.push(
        (await themeButton(page).getAttribute("aria-label"))!.split(".")[0]!,
      );
      await themeButton(page).click();
    }
    expect(modes).toEqual([
      "Theme: auto",
      "Theme: light",
      "Theme: dark",
      "Theme: auto",
    ]);
  });

  test("stored dark applies before the bundle runs and survives reload", async ({
    page,
  }) => {
    await page.goto("/");
    await themeButton(page).click();
    await themeButton(page).click();
    expect(await background(page)).not.toBe(LIGHT_BG);
    await page.reload();
    expect(await background(page)).not.toBe(LIGHT_BG);
    await expect(themeButton(page)).toHaveAttribute(
      "aria-label",
      "Theme: dark. Click to change.",
    );
  });

  test("inline script sets data-theme without the bundle", async ({ page }) => {
    await page.route("**/dist/assets/*.js", (route) => route.abort());
    await page.addInitScript(() => localStorage.setItem("theme", "dark"));
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  });

  test("garbage stored value falls back to auto", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("theme", "purple"));
    await page.goto("/");
    await expect(page.locator("html")).not.toHaveAttribute("data-theme");
    await expect(themeButton(page)).toHaveAttribute(
      "aria-label",
      "Theme: auto. Click to change.",
    );
  });
});

for (const scheme of ["light", "dark"] as const) {
  test(`result colors and every other page are readable in ${scheme}`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: scheme });
    // Practice guesses that color every kind of cell: Eddie (red, orange), then Cookie (green)
    await page.goto("/how-to-play");
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await page.getByRole("button", { name: "Eddie", exact: true }).click();
    await page.getByRole("button", { name: "Next guess" }).click();
    await page.getByRole("button", { name: "Cookie", exact: true }).click();
    for (const selector of [
      ".practice-board .correct",
      ".practice-board .partially-correct",
      ".practice-board .incorrect",
      ".practice-board > .row:first-child .cell",
      ".pet-option",
    ]) {
      expect(
        await contrast(page.locator(selector).first()),
        selector,
      ).toBeGreaterThanOrEqual(WCAG_AA);
    }
    await page.goto("/login");
    for (const selector of [
      "#login-email",
      "#login-button",
      ".btn-secondary, .btn-quiet, #theme-button",
    ]) {
      expect(
        await contrast(page.locator(selector).first()),
        selector,
      ).toBeGreaterThanOrEqual(WCAG_AA);
    }
    await page.locator("#login-email").fill("nope");
    await page.locator("#login-button").click();
    expect(
      await contrast(page.locator("#login-status")),
      "error",
    ).toBeGreaterThanOrEqual(WCAG_AA);
  });

  test(`the 404 page follows the ${scheme} theme`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("/nowhere");
    expect((await background(page)) === LIGHT_BG).toBe(scheme === "light");
  });
}

test("the theme choice carries over to other pages", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await themeButton(page).click();
  await themeButton(page).click();
  await page.goto("/login");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(themeButton(page)).toHaveText("Theme: dark");
  expect(await background(page)).not.toBe(LIGHT_BG);
});

test("the header fits a phone in one row: brand, help, theme and account", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/");
  await expect(page.locator(".nav")).toBeHidden();
  const brand = (await page.locator(".brand").boundingBox())!;
  const help = (await page.locator("#help-link").boundingBox())!;
  const theme = (await themeButton(page).boundingBox())!;
  const signIn = (await page.locator("#signin-link").boundingBox())!;
  const header = (await page.locator(".site-header").boundingBox())!;
  expect(brand.x + brand.width).toBeLessThanOrEqual(help.x);
  expect(help.x + help.width).toBeLessThanOrEqual(theme.x);
  expect(theme.x + theme.width).toBeLessThanOrEqual(signIn.x);
  expect(signIn.x + signIn.width).toBeLessThanOrEqual(304);
  expect(header.height).toBeLessThanOrEqual(57);
  await page.locator("#help-link").click();
  await expect(page).toHaveURL(/\/how-to-play$/);
});

test("a signed-in phone header keeps one row with an avatar-only account button", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.request.post("/api/test/login", {
    data: { email: "a.long.name.for.the.header@example.test" },
  });
  await page.goto("/");
  const account = page.locator("#user-menu-button");
  await expect(account).toHaveAccessibleName(/a\.long\.name\.for\.the\.header/);
  await expect(page.locator("#account-name")).toBeHidden();
  const theme = (await themeButton(page).boundingBox())!;
  const box = (await account.boundingBox())!;
  expect(theme.x + theme.width).toBeLessThanOrEqual(box.x);
  expect(box.x + box.width).toBeLessThanOrEqual(304);
  expect(Math.abs(box.y - theme.y)).toBeLessThanOrEqual(2);
});

test("the site uses the self-hosted typewriter font", async ({ page }) => {
  await page.goto("/");
  await page.locator("h1").waitFor();
  const font = await page.evaluate(async () => {
    await document.fonts.ready;
    return {
      family: getComputedStyle(document.body).fontFamily,
      loaded: document.fonts.check('16px "Courier Prime"'),
    };
  });
  expect(font.family).toMatch(/^"Courier Prime"/);
  expect(font.loaded).toBe(true);
});
