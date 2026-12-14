import { expect, test, type Locator, type Page } from "@playwright/test";
import { layoutProblems } from "./layout-problems.ts";

// Smallest supported phone (spec #66, Testing Decisions)
test.use({ viewport: { width: 320, height: 568 } });

let counter = 0;
const unique = (): string =>
  `${Date.now().toString(36)}${counter++}${Math.random().toString(36).slice(2, 6)}`;

async function fitsThePhone(page: Page): Promise<void> {
  const [scroll, client] = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    document.documentElement.clientWidth,
  ]);
  expect(scroll).toBeLessThanOrEqual(client!);
  expect(await page.evaluate(layoutProblems)).toEqual([]);
}

// The control is shown and lies fully inside the screen's width
async function onScreen(...controls: Locator[]): Promise<void> {
  for (const control of controls) {
    await expect(control).toBeVisible();
    const box = (await control.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(320);
  }
}

test("the gallery, Create, My games and the editor fit a 320px phone", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("#gallery-loading")).toBeHidden();
  await onScreen(page.locator(".game-card").first());
  await fitsThePhone(page);

  await page.request.post("/api/test/login", {
    data: { email: `mobile-${unique()}@example.test` },
  });
  await page.goto("/create");
  await onScreen(
    page.locator("#game-name"),
    page.locator("#game-slug"),
    page.locator("#create-button"),
  );
  await fitsThePhone(page);

  await page.locator("#game-name").fill(`Phone ${unique()}`);
  await page.locator("#create-button").click();
  await expect(page).toHaveURL(/\/g\/[^/]+\/edit$/);
  await expect(page.locator("#loading-state")).toBeHidden();
  for (const tab of ["details", "attributes", "entries", "answers"]) {
    await page.locator(`#tab-${tab}`).click();
    await onScreen(page.locator(`#tab-${tab}`));
    await fitsThePhone(page);
  }
  await page.locator("#tab-attributes").click();
  await page.locator("#attr-new").click();
  await onScreen(page.locator("#attr-name"), page.locator("#attr-type"));
  await fitsThePhone(page);
  await page.locator("#attr-cancel").click();
  await page.locator("#tab-entries").click();
  await fitsThePhone(page);
  await page.locator("#entry-new").click();
  await onScreen(page.locator("#entry-submit"));
  await fitsThePhone(page);
  await page.locator("#entry-cancel").click();

  await page.goto("/my-games");
  await expect(page.locator("#mine-loading")).toBeHidden();
  await onScreen(page.locator("#mine > *").first());
  await fitsThePhone(page);
});

test("Settings fits a 320px phone and keeps a switch turned off", async ({
  page,
}) => {
  await page.request.post("/api/test/login", {
    data: { email: `settings-${unique()}@example.test` },
  });
  await page.goto("/");
  await page.locator("#user-menu-button").click();
  await page.locator("#settings-link").click();
  await expect(page).toHaveURL(/\/settings$/);
  const review = page.locator("#mail-review");
  await onScreen(page.locator("#mail-all"), review);
  await fitsThePhone(page);
  await expect(review).toHaveAttribute("aria-checked", "true");
  await review.click();
  await expect(review).toHaveAttribute("aria-checked", "false");
  await page.reload();
  await expect(review).toHaveAttribute("aria-checked", "false");
});

// Found by the fuzzer (fuzz.spec.ts): one long word in a game's name pushed the Play page sideways
test("a game named with one long word still fits a 320px phone", async ({
  page,
}) => {
  await page.request.post("/api/test/login", {
    data: { email: `mobile-${unique()}@example.test` },
  });
  const name = `Supercalifragilistic${unique()}`;
  const { slug } = (await (
    await page.request.post("/api/games", { data: { name } })
  ).json()) as { slug: string };
  await page.goto(`/g/${slug}`);
  await expect(page.locator("h1")).toHaveText(name, { ignoreCase: true });
  await fitsThePhone(page);
});

test("the layout check flags overlapping, flush and squeezed controls", async ({
  page,
}) => {
  await page.setContent(`
    <div style="display:flex">
      <button style="width:80px">One</button><button style="width:80px">Two</button>
    </div>
    <div style="display:flex;gap:8px;margin-top:16px">
      <button style="width:80px">Apart</button><button style="width:80px">Fine</button>
    </div>
    <button style="position:absolute;top:0;left:20px">Over</button>
    <div style="display:flex;margin-top:16px">
      <a href="#" style="display:inline-flex;padding:0 12px">Ghost</a><button>Next</button>
    </div>
    <div role="group" style="display:flex;margin-top:16px">
      <button>Typing</button><button>Selecting</button>
    </div>
    <div style="position:sticky;top:0"><button>Pinned</button></div>
    <div style="display:flex;width:300px;margin-top:16px">
      <p style="flex:1;min-width:0">a notice that should never be squeezed into one word a line</p>
      <button style="width:260px">A wide button</button>
    </div>
  `);
  const problems = await page.evaluate(layoutProblems);
  expect(problems.join("\n")).toMatch(/flush: button "One" and button "Two"/);
  expect(problems.join("\n")).toMatch(
    /overlap: button "Over" and button "One"/,
  );
  expect(problems.join("\n")).toMatch(/squeezed text: p/);
  expect(problems.join("\n")).toMatch(/flush: a "Ghost" and button "Next"/);
  expect(problems.join("\n")).not.toMatch(/"Apart"|"Typing"|"Pinned"/);
});
