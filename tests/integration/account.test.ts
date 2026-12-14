import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";
import { createApp } from "../../src/server/app.ts";
import {
  EMAIL_INVITE_KEEP_MS,
  expireEmailInvites,
} from "../../src/server/friends.ts";
import { MIGRATIONS_DIR } from "../../src/server/main.ts";
import { migrate } from "../../src/server/migrate.ts";
import { startDb } from "./postgres.ts";
import type { TestDb } from "./postgres.ts";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Body = any;

const NOW = new Date("2026-10-16T10:00:00Z");

describe("own account: export and delete", () => {
  let db: TestDb;
  let server: Server;
  let url: string;

  const send = async (
    method: string,
    path: string,
    cookie: string | null,
  ): Promise<{ status: number; body: Body; headers: Headers }> => {
    const res = await fetch(`${url}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(cookie !== null && { Cookie: cookie }),
      },
    });
    return { status: res.status, body: await res.json(), headers: res.headers };
  };
  const login = async (email: string): Promise<string> => {
    const res = await fetch(`${url}/api/test/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    return res.headers.get("set-cookie")!.split(";")[0]!;
  };
  const idOf = async (email: string): Promise<number> =>
    (await db.pool.query("select id::int from users where email = $1", [email]))
      .rows[0].id as number;
  const count = async (sql: string, args: unknown[]): Promise<number> =>
    (await db.pool.query(`select count(*)::int c from ${sql}`, args)).rows[0]
      .c as number;
  const seed = async (id: number, other: number): Promise<void> => {
    await db.pool.query(
      `insert into games (slug, name, owner_id, start_date) values ('mine', 'Mine', $1, '2026-10-01')`,
      [id],
    );
    await db.pool.query(
      `insert into game_results (game_id, day, player, guesses, seconds)
       select id, '2026-10-16', $1, 3, 40 from games where slug = 'petdle'`,
      [`user:${id}`],
    );
    await db.pool.query(
      `insert into friendships (requester_id, addressee_id, created_at) values ($1, $2, $3)`,
      [other, id, NOW],
    );
    await db.pool.query(
      `insert into friend_email_requests (requester_id, email, created_at) values ($1, 'stranger@x.test', $2)`,
      [id, NOW],
    );
  };

  beforeAll(async () => {
    db = await startDb();
    await migrate(db.pool, MIGRATIONS_DIR);
    server = await new Promise<Server>((resolve) => {
      const s = createApp({
        pool: db.pool,
        now: () => NOW,
        testLogin: true,
      }).listen(0, "127.0.0.1", () => resolve(s));
    });
    url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  afterAll(async () => {
    server.close();
    await db.stop();
  });
  beforeEach(async () => {
    await db.pool.query("delete from users");
    await db.pool.query("delete from game_results");
  });

  it("refuses both without a session", async () => {
    assert.equal((await send("GET", "/api/me/export", null)).status, 401);
    assert.equal((await send("DELETE", "/api/me", null)).status, 401);
  });

  it("exports every row tied to the account, without token hashes", async () => {
    const cookie = await login("me@x.test");
    await login("friend@x.test");
    const id = await idOf("me@x.test");
    await seed(id, await idOf("friend@x.test"));
    const { status, body, headers } = await send(
      "GET",
      "/api/me/export",
      cookie,
    );
    assert.equal(status, 200);
    assert.match(
      headers.get("content-disposition") ?? "",
      /^attachment; filename="?guessdle-data\.json"?$/,
    );
    assert.equal(body.users[0].email, "me@x.test");
    assert.equal(body["games.owner_id"][0].slug, "mine");
    assert.equal(body.game_results[0].guesses, 3);
    assert.equal(body["friendships.addressee_id"].length, 1);
    assert.equal(
      body["friend_email_requests.requester_id"][0].email,
      "stranger@x.test",
    );
    assert.equal(body["sessions.user_id"].length, 1);
    assert.doesNotMatch(JSON.stringify(body), /token_hash|google_sub/);
  });

  it("deletes the account, its games, results and friendships, and signs out", async () => {
    const cookie = await login("me@x.test");
    await login("friend@x.test");
    const id = await idOf("me@x.test");
    await seed(id, await idOf("friend@x.test"));
    const res = await send("DELETE", "/api/me", cookie);
    assert.equal(res.status, 200);
    assert.match(res.headers.get("set-cookie") ?? "", /sid=;/);
    assert.equal(await count("users where id = $1", [id]), 0);
    assert.equal(await count("games where slug = $1", ["mine"]), 0);
    assert.equal(
      await count("game_results where player = $1", [`user:${id}`]),
      0,
    );
    assert.equal(await count("friendships", []), 0);
    assert.equal(await count("friend_email_requests", []), 0);
    assert.equal(await count("users where email = $1", ["friend@x.test"]), 1);
    assert.equal((await send("GET", "/api/me/export", cookie)).status, 401);
  });

  it("expires email invites to no account after 30 days, keeping newer ones", async () => {
    await login("me@x.test");
    const id = await idOf("me@x.test");
    const old = new Date(NOW.getTime() - EMAIL_INVITE_KEEP_MS - 1000);
    await db.pool.query(
      `insert into friend_email_requests (requester_id, email, created_at)
       values ($1, 'old@x.test', $2), ($1, 'new@x.test', $3)`,
      [id, old, NOW],
    );
    await expireEmailInvites(db.pool, NOW);
    const { rows } = await db.pool.query<{ email: string }>(
      "select email from friend_email_requests",
    );
    assert.deepEqual(
      rows.map((r) => r.email),
      ["new@x.test"],
    );
  });
});
