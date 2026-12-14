import type { Express } from "express";
import { exportAccount } from "../account.ts";
import { clearSessionCookie, requestUser } from "../auth.ts";
import { uploadRefs } from "../upload-refs.ts";
import { fail, type AppContext } from "./context.ts";

export function accountRoutes(
  app: Express,
  { pool, now, secureCookies }: AppContext,
  uploadsDir: string,
): void {
  const refs = uploadRefs(pool, uploadsDir);

  app.get("/api/me/export", async (req, res) => {
    res.set("Cache-Control", "no-store");
    const user = await requestUser(pool, req, now());
    const data = user && (await exportAccount(pool, user.id));
    if (!data) {
      fail(res, "unauthorized");
      return;
    }
    res.attachment("guessdle-data.json");
    res.json({ exportedAt: now().toISOString(), ...data });
  });

  app.delete("/api/me", async (req, res) => {
    const user = await requestUser(pool, req, now());
    if (!user) {
      fail(res, "unauthorized");
      return;
    }
    await refs.dropUser(user.id);
    clearSessionCookie(res, secureCookies);
    res.json({ ok: true });
  });
}
