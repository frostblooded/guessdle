import assert from "node:assert/strict";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, it } from "vitest";
import {
  CONTACT,
  OPERATOR,
  PrivacyPage,
} from "../../src/routes/privacy-page.tsx";

afterEach(cleanup);

describe("PrivacyPage", () => {
  it("names the operator, a mail link and every section GDPR asks for", () => {
    render(
      <MemoryRouter>
        <PrivacyPage />
      </MemoryRouter>,
    );
    assert.match(document.body.textContent ?? "", new RegExp(OPERATOR));
    for (const link of screen.getAllByRole("link", { name: CONTACT })) {
      assert.equal(link.getAttribute("href"), `mailto:${CONTACT}`);
    }
    for (const name of [
      /who runs guessdle/i,
      /what is stored and why/i,
      /what other people see/i,
      /cookies and browser storage/i,
      /who helps run it/i,
      /how long it is kept/i,
      /your rights/i,
    ]) {
      screen.getByRole("heading", { name });
    }
    assert.equal(
      screen.getByRole("link", { name: "Settings" }).getAttribute("href"),
      "/settings",
    );
  });
});
