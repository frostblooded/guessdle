import type pg from "pg";

type Q = Pick<pg.Pool, "query">;

const SECRET_COLUMNS = new Set(["token_hash", "google_sub"]);

const withoutSecrets = (rows: Record<string, unknown>[]) =>
  rows.map((row) =>
    Object.fromEntries(
      Object.entries(row).filter(([key]) => !SECRET_COLUMNS.has(key)),
    ),
  );

export type AccountExport = Record<string, Record<string, unknown>[]>;

export async function exportAccount(
  q: Q,
  userId: number,
): Promise<AccountExport | null> {
  const user = await q.query<{ email: string }>(
    "select * from users where id = $1",
    [userId],
  );
  if (user.rows.length === 0) {
    return null;
  }
  const out: AccountExport = { users: withoutSecrets(user.rows) };
  const links = await q.query<{ name: string; col: string }>(
    `select c.conrelid::regclass::text as name, a.attname as col
     from pg_constraint c
     join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any(c.conkey)
     where c.contype = 'f' and c.confrelid = 'users'::regclass
     order by 1, 2`,
  );
  for (const { name, col } of links.rows) {
    const { rows } = await q.query<Record<string, unknown>>(
      `select * from ${name} where ${col} = $1`,
      [userId],
    );
    out[`${name}.${col}`] = withoutSecrets(rows);
  }
  for (const name of ["game_results", "quiz_results"]) {
    const { rows } = await q.query<Record<string, unknown>>(
      `select * from ${name} where player = $1`,
      [`user:${userId}`],
    );
    out[name] = rows;
  }
  const logins = await q.query<Record<string, unknown>>(
    `select created_at, expires_at, used_at from login_tokens
     where lower(email) = lower($1) order by created_at`,
    [user.rows[0]!.email],
  );
  out["login_tokens"] = logins.rows;
  return out;
}
