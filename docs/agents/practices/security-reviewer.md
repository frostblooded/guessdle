# Security reviewer: researched practices

The security-reviewer agent's checklist for reviewing Guessdle changes (Express 5 API on Postgres, nginx behind a Cloudflare tunnel, magic-link sign-in, sharp-processed uploads, Wikipedia import, WebSocket parties). It builds on `CODING_STANDARDS.md` ("Security-sensitive code") and does not repeat it. Where this file disagrees with `CODING_STANDARDS.md` or `CLAUDE.md`, those win. The items come from the sources at the end, mapped onto this stack, and were researched on 2026-12-14. An item here is something to check, not a finding: report only what the diff shows.

## How to use it

- Start from the OWASP Top 10 2025 risks that apply here: A01 Broken Access Control (SSRF now sits inside it), A02 Security Misconfiguration, A03 Software Supply Chain Failures, A05 Injection, A07 Authentication Failures, A09 Logging and Alerting Failures, and A10 Mishandling of Exceptional Conditions (failing open).
- AI-written code most often breaks API authorization and business logic, not SQL injection. Hardcoded secrets and made-up package names come next. Read every new route's guard before you read its body.
- Test across accounts. For each new id-taking route, ask what happens when account B sends account A's id, and whether an integration test covers it.

## Access control and IDOR

- [ ] Deny by default. A new route starts as "no access" and adds who may use it. Look for a guard (`requestUser`, `resolveGame(..., "play" | "edit")`, `adminRoute`) and check its result before any query runs.
- [ ] Scope the query itself to the actor: `... where id = $1 and game_id = $2` or `and owner_id = $3`, not `where id = $1` with an ownership check in JS afterwards. A check in JS is fine only if it runs on the same row inside the same transaction.
- [ ] Take the user id from the session (`requestUser`), never from the body, query or URL.
- [ ] Ids in arrays: bulk endpoints (reorder, delete many, import) check every id, not just the first. `where id = any($1::int[]) and game_id = $2` must affect `ids.length` rows, or the request fails.
- [ ] No mass assignment. Updates name their columns. A body spread into SQL or into an object that is later saved can set `admin`, `owner_id`, `status` or `banned_at`.
- [ ] Missing and forbidden look the same (404) when the object's existence is private: unapproved games, private playlists, friend lists.
- [ ] Banned users and guests: every mutating route decides what each one gets. Routes copied from an existing route carry its guard; new routes often don't.
- [ ] Static resources: files under `/uploads/` are public by URL. Nothing private (unapproved covers, the answer's photo before the reveal) may depend on the name staying unguessable, unless the design accepts that.
- [ ] WebSocket messages are requests too. Each party message checks that the sender is in that party and may do that action (host only, the current round).
- [ ] Optional defence in depth: Postgres row-level security denies by default, but the table owner and `BYPASSRLS` roles skip it unless the table has `FORCE ROW LEVEL SECURITY`. With one app role it only helps if the role does not own the tables. Raise it as a suggestion, never as a finding.

## Game integrity (never leak answers)

- [ ] Search every new response shape for the answer: the entry id, its name, its image URL, a `correct` flag on a list, ordering that reveals it, counts ("1 entry matches"), or a hint field filled in early.
- [ ] Blur and sequence games: the clear image URL and later frames are never sent before they are revealed. The blurred image is rendered on the server (`routes/blur.ts`), so check that a new route does not hand out the source `/uploads/...` name.
- [ ] Error paths count: a 400 that echoes "answer X has no attribute Y", or a log line in a public log, leaks the same as a 200.
- [ ] Caching: answer-bearing responses are `no-store` or per user. nginx never caches `/api/`. Tomorrow's answer is never sent early in a shared or `immutable` file.
- [ ] Quiz and party: the server grades. The client gets only "right/wrong plus feedback" until the round closes for everyone in the party.
- [ ] Timing and enumeration: a guess endpoint must not let a player try every entry cheaply. Check the rate limit and the guess cap per day or round.

## Magic-link sign-in and sessions

Already in `CODING_STANDARDS.md`: random hashed single-use short-lived tokens, a uniform `email/request` answer, `verify` as a POST behind the guard. Also check:

- [ ] The link's base URL comes from config (`mail.publicUrl`), never from `Host` or `X-Forwarded-Host`. Host-header injection in reset links is a classic flaw.
- [ ] The `/verify` page sends `Referrer-Policy: no-referrer` (or loads nothing third-party) so the token in `?token=` cannot leak through `Referer`. Access logs drop query strings (`log_format noquery` in `deploy/nginx.conf`); keep it that way for any new log, proxy or analytics.
- [ ] The `verify` route itself is rate-limited per IP (tokens are 256-bit, but the limit also stops log spam), and `email/request` limits per address, per requester and site-wide (`email-login.ts`).
- [ ] Login issues a fresh session token and never reuses one sent by the client (no session fixation). Logout deletes the row on the server and clears the cookie.
- [ ] Privilege changes (admin granted, ban) take effect on the next request because the flag is read with the session (`userForSession`), not cached in the cookie or in memory.
- [ ] Session lifetime: there is an idle timeout (30 days, sliding). OWASP also wants an absolute cap. Ask whether "sign out everywhere" or a cap is wanted before flagging it.
- [ ] Cookie: `HttpOnly`, `Secure` in prod, `SameSite=Lax`, `Path=/`, no `Domain`. The `__Host-` name prefix would lock it to the host; suggest it, it is not required.
- [ ] CSRF: `csrfGuard` compares `Origin` with `Host` and requires a JSON or octet-stream body, which forces a CORS preflight. Check that new mutating routes are under `/api`, that no route changes state on GET (SameSite=Lax sends cookies on top-level GETs), and that nothing adds permissive CORS. Fetch Metadata (`Sec-Fetch-Site: cross-site` → reject) is OWASP's main defence now; suggest it as an extra layer.

## Uploads and image processing

- [ ] The size cap is in both places: nginx `client_max_body_size` and `express.raw({ limit })` / `processImage`. A new upload route without its own nginx `location` gets the 10k `/api/` cap.
- [ ] Magic-byte check (JPEG, PNG, WebP), then decode and re-encode to WebP through sharp, then a server-made random name (`storeWebp`). Never keep or serve the original bytes, the client's file name or the client's content type.
- [ ] Pixel bombs: keep `limitInputPixels` on every `sharp(untrusted)` call, including second passes (`cropTo`, `squarePhoto`, blur). Never set `unlimited: true` or relax `failOn` for user input. Optional hardening: `sharp.block` the loaders we don't use (GIF, TIFF, SVG, VIPS, PDF).
- [ ] Keep sharp current. GHSA-f88m-g3jw-g9cj (libvips, High) was fixed in 0.35.0. Only the latest release gets fixes.
- [ ] CPU and memory: image work runs on libuv threads, but a burst of large uploads or imports can starve the API. Check that new image paths go through the upload rate limit and quota (`uploadLimit`, `quotaBytes`) and that batch work is bounded (`mapLimited`).
- [ ] References: a URL saved into an entry or cover must be one of the actor's own uploads (CODING_STANDARDS covers this). Releasing an upload must not delete a file that another game still uses (`upload-refs.ts`).
- [ ] Serving: `/uploads/` is the same origin as the app. Files are always WebP, but send `X-Content-Type-Options: nosniff` so a stray file is never sniffed as HTML.

## Fetching remote URLs (Wikipedia/Wikimedia import)

- [ ] The server fetches only from an exact host allowlist (`IMPORT_IMAGE_HOSTS`, an exact `host` match, `https:` only), never by suffix or substring. Any new host goes through the same parser and the same list.
- [ ] Redirects off (`redirect: "error"`). A followed redirect turns an allowlisted URL into a request to `localhost:5432` or `169.254.169.254`.
- [ ] Timeouts and a size cap while reading: `AbortSignal.timeout` exists. Also stop reading past `MAX_UPLOAD_BYTES` instead of `await res.arrayBuffer()` on an unbounded body.
- [ ] A host allowlist does not stop DNS rebinding. For one fixed public host the risk is low; if user-chosen hosts are ever allowed, resolve, check the IP is public and connect to that IP.
- [ ] The response is untrusted: it goes through `processImage` like an upload, and errors back to the client are generic (no internal hostnames, status lines or stack traces).
- [ ] The Wikipedia page itself is fetched and parsed in the browser (`src/routes/import/wikipedia.ts`). `DOMParser` output must only be read as `textContent`; never insert it with `innerHTML` or `dangerouslySetInnerHTML`.

## Rate limiting and DoS

- [ ] Each new expensive or abusable route (sign-in, guesses, uploads, imports, friend requests, emails sent to other people) sits under a limiter. The app limiter (`rate-limit.ts`) is in memory per process: fine for one container, not for several.
- [ ] Client IP: `app.set("trust proxy", 1)` trusts exactly one hop (nginx), and nginx takes the real IP from `CF-Connecting-IP` only from private ranges. Never set `trust proxy` to `true`. A new proxy hop changes this count.
- [ ] nginx `limit_req` zones match the route: a new path outside `location /api/` gets no limit.
- [ ] ReDoS: new regexes on user input avoid nested quantifiers and overlapping alternatives. Inputs are length-capped before matching.
- [ ] Emails to third parties (friend requests, owner mail) are limited and can be turned off, so the site cannot be used to spam.

## Secrets, logs and errors

- [ ] No secrets in code, tests, fixtures, `VITE_*` variables or the client bundle. Server env only. `.env` stays out of git.
- [ ] Logs never contain session or login tokens, cookies, full request bodies or email addresses unless needed. Keep the query string out of URLs in logs (`noquery`); the Server logs workflow publishes logs in public Actions runs.
- [ ] Do log security events: admin actions, bans, failed admin checks, rate-limit hits, imports and uploads. Put user text in a structured field, length-capped, with CR/LF escaped.
- [ ] Errors fail closed: a thrown guard or DB error never falls through to `next()` as success. The error handler returns `{ error: "server_error" }` without a stack (`app.ts`). New handlers catch their own async errors (Express 5 forwards rejected promises, but `ws` and timers do not).

## Headers and CSP for the SPA (nginx)

- [ ] Gotcha: in nginx, any `add_header` in a `location` drops every `add_header` inherited from `server`. Put the security headers in one include and repeat it in each location that sets its own `Cache-Control` (`/dist/`, `/uploads/`, `/api/maintenance`). Use `always` so 4xx and 5xx get them too. Check with `curl -I` on several paths.
- [ ] Baseline set: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` (`no-referrer` on `/verify`), `X-Frame-Options: DENY` plus CSP `frame-ancestors 'none'`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, `Cross-Origin-Opener-Policy: same-origin`. HSTS (`max-age=63072000; includeSubDomains`) goes at the Cloudflare edge or in nginx, after checking that every subdomain is HTTPS. Drop `X-Powered-By` (`app.disable("x-powered-by")`) and `server_tokens off`. Leave `X-XSS-Protection` unset.
- [ ] CSP for this app: it is static and served without a server-side nonce, so use a hash-based strict CSP. Hash the inline theme script in `index.html` (ADR 0006): `script-src 'sha256-…' 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; img-src 'self' data: https://upload.wikimedia.org; connect-src 'self' wss: https://*.wikipedia.org`. Roll it out as `Content-Security-Policy-Report-Only` first. `/g/<slug>` is served by the API (`routes/shell.ts`) and needs the same header.
- [ ] Any change to the inline script changes its hash. A build step or test should keep the CSP and the script in step.
- [ ] Sinks in React: `dangerouslySetInnerHTML` (QR SVG in `party-room.tsx`), `innerHTML` (`image-cropper.ts`), `href={userValue}` (block `javascript:`), and `window.location = userValue` (open redirect). Each needs input that the app made itself or checked against an allowlist.

## Deploy: tunnel, nginx, Docker

- [ ] The origin has no inbound port open to the internet. Only `cloudflared` connects out, and nginx and the API are reachable only on the compose network. A new `ports:` mapping in `deploy/compose.prod.yaml` exposes the origin and lets anyone fake `CF-Connecting-IP`.
- [ ] The API runs as `USER node`, the Postgres role is not a superuser, and the backup volume is not served.
- [ ] Every new app route is listed in nginx, `scripts/server.mjs` `ROUTES` and the app (CLAUDE.md). `/index.html` stays `internal`.

## Dependencies and supply chain

- [ ] `npm ci` (lockfile-exact) in Docker and CI. A diff that changes `package-lock.json` without a matching `package.json` change, or adds `resolved` URLs outside `registry.npmjs.org`, needs a reason.
- [ ] A new dependency exists on npm under that exact name (AI tools suggest packages that don't exist, and attackers register those names), is maintained, and is needed. Prefer Node built-ins.
- [ ] Install scripts: npm 11 records approved packages in `package.json` `allowScripts` (`npm approve-scripts`). For now it only warns; a later npm will block unapproved scripts. A new dependency with a `postinstall` needs a look. `--ignore-scripts` is the strict option.
- [ ] `npm audit --omit=dev` on the diff's lockfile. Flag High or Critical issues in runtime dependencies (express, pg, sharp, ws, nodemailer). Dev-only advisories are Low unless they reach the build output.
- [ ] Optional: `min-release-age` (npm ≥ 11.10) delays brand-new releases, which are where worm-style attacks land.

## Privacy (UK GDPR basics)

- [ ] Data minimisation: collect only what the feature needs. A new column holding personal data (email, IP, friend graph, play history tied to a user) needs a purpose.
- [ ] Storage limitation: every personal-data table has a retention rule and a sweep (login tokens and sessions are swept; check new tables such as hashed requester IPs and party joins). Deleting an account removes or anonymises its rows, and backups age out.
- [ ] Emails never show up in public responses (profiles, friends lists, party rosters, admin exports sent to non-admins).

## Sources

Read for this file on 2026-12-14:

- OWASP Top 10 2025, introduction: https://top10.owasp.org/2025/0x00_2025-Introduction/
- OWASP Authorization Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html
- OWASP IDOR Prevention Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Insecure_Direct_Object_Reference_Prevention_Cheat_Sheet.html
- OWASP Forgot Password Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html
- OWASP Session Management Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html
- OWASP CSRF Prevention Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html
- OWASP File Upload Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html
- OWASP SSRF Prevention Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html
- OWASP Logging Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html
- OWASP Node.js Security Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Nodejs_Security_Cheat_Sheet.html
- OWASP HTTP Headers Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Headers_Cheat_Sheet.html
- Express, Production best practices: security: https://www.expressjs.com/en/advanced/best-practice-security.html
- Node.js, Security best practices: https://nodejs.org/en/learn/getting-started/security-best-practices
- node-postgres, Queries: https://node-postgres.com/features/queries
- PostgreSQL, Row Security Policies: https://www.postgresql.org/docs/current/ddl-rowsecurity.html
- web.dev, Strict CSP: https://web.dev/articles/strict-csp
- Mozilla, Web Security Guidelines: https://infosec.mozilla.org/guidelines/web_security
- nginx `add_header` inheritance pitfall (Peter Bengtsson): https://peterbe.com/plog/be-very-careful-with-your-add_header-in-nginx
- Cloudflare, Protect your origin server: https://developers.cloudflare.com/fundamentals/basic-tasks/protect-your-origin-server/
- sharp, Security: https://sharp.pixelplumbing.com/security
- sharp advisory GHSA-f88m-g3jw-g9cj: https://github.com/lovell/sharp/security/advisories/GHSA-f88m-g3jw-g9cj
- npm, `npm approve-scripts` (v11): https://docs.npmjs.com/cli/v11/commands/npm-approve-scripts/
- ICO, Storage limitation principle: https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/data-protection-principles/a-guide-to-the-data-protection-principles/storage-limitation/
- Cloud Security Alliance, AI code generation vulnerability debt (2026): https://labs.cloudsecurityalliance.org/research/csa-research-note-ai-codegen-vulnerability-debt-20260406-csa/
- ASVS 5.0 overview (SoftwareMill): https://softwaremill.com/whats-new-in-asvs-5-0/
