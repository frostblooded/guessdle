# Ops practices (researched checklist)

The ops role's reusable checklist for Guessdle's self-hosted stack: Docker Compose (`web`/nginx, `api`, `db`/Postgres, `backup`) on the home server behind a Cloudflare tunnel, deployed by `.github/workflows/deploy.yml` when `master` is pushed to `prod`. It distils primary sources (listed at the end) into checks for this stack. It is guidance, not a spec: `CLAUDE.md` and `docs/deploy.md` (and the ADRs they point to) win on any conflict. Researched 2026-12-14; recheck sources before relying on version-specific details.

## Images (`Dockerfile`)

- [ ] Multi-stage: the final image holds only what it runs. Here `api` copies `src/server`, `src/game`, `db` and the built `index.html`; `prod` copies only the built shell and `dist/`. Any new folder the server imports must be copied (CI's "API image loads" step catches a miss).
- [ ] `.dockerignore` keeps the build context small and secret-free: `.git`, `node_modules`, `dist`, `uploads`, test output, and any `.env` or `deploy/.env` (add it if a new secret file appears).
- [ ] Base images are trusted, minimal and pinned. Tags (`node:24-alpine`, `postgres:17-alpine`, `nginxinc/nginx-unprivileged:alpine`) are mutable; for full reproducibility pin by digest (`node:24-alpine@sha256:...`) and let Dependabot (`package-ecosystem: docker`) bump them.
- [ ] Rebuild regularly with `--pull` so base-image security fixes land even when the code has not changed.
- [ ] Run as non-root: `USER node` (uid 1000) in `api`, `USER postgres` in `backup`, the unprivileged nginx image in `prod`. Volumes the user must write are `chown`ed in the image (`uploads`).
- [ ] Node: `CMD ["node", ...]`, never `npm start` (signals reach Node directly); an init as PID 1 (`init: true` in compose, or tini) forwards SIGTERM; set `NODE_ENV=production` in the runtime image; install with `npm ci --omit=dev`.
- [ ] Healthchecks are cheap and exit 0/1 only (2 is reserved). Docker defaults: interval 30s, timeout 30s, retries 3, start-period 0s; failures inside `start_period` do not count, so size it to cover migrations (api uses 120s).
- [ ] Optional: cap memory per container (`mem_limit`, or `-m 300M` in `docker run` terms) so one runaway service cannot starve Postgres or the immich stack sharing the host.

## Compose (`deploy/compose.prod.yaml`)

- [ ] Startup order uses readiness, not just start: `depends_on: { db: { condition: service_healthy } }`. `service_started` does not wait for readiness; `service_completed_successfully` suits one-shot jobs (e.g. a separate migrate service). Add `restart: true` under a dependency when the dependant must reconnect after that dependency is restarted by compose.
- [ ] `web` depends on `api` only by start order today; if nginx must not serve before the API is healthy, use `condition: service_healthy`.
- [ ] Restart policy `unless-stopped` for long-running services (survives daemon/host reboot, respects a manual stop). A policy only kicks in after the container has run 10 s. Do not also manage the containers with systemd.
- [ ] Docker does not restart an `unhealthy` container by itself; health gates `depends_on` and `up --wait`, not recovery. Alert on it instead (Monitoring).
- [ ] Secrets: prefer compose `secrets:` (files mounted at `/run/secrets/<name>`) over environment variables, which leak into `docker inspect`, child processes and debug logs. The postgres image reads `POSTGRES_PASSWORD_FILE`; the api would need to read the file itself. Today `deploy/.env` (untracked, server only) is the accepted approach; keep it `chmod 600`.
- [ ] Only `web` joins the external `immich_default` network; `api` and `db` stay on `internal` with no published ports.
- [ ] Named volumes (`db-data`, `uploads`, `backups`) survive `down`; never run `down -v` in a script.
- [ ] Log rotation: the `json-file` driver defaults to `max-size: -1` (unlimited) and does not rotate. Set it per service or in the host's `/etc/docker/daemon.json` (values are strings; only new containers pick it up):
  ```yaml
  logging:
    driver: json-file
    options: { max-size: "10m", max-file: "3" }
  ```

## Deploy (`deploy/start.sh`, `deploy-home` job)

- [ ] Build before you stop anything: `docker compose build` (with `--pull`) first, so a failed build leaves the old containers serving. Only then `up -d --wait`. Running `down` first turns every build failure into an outage.
- [ ] `up -d --wait --wait-timeout N` makes the job red when a service never gets healthy (already in place); print `ps -a` on failure and point at the Server logs workflow.
- [ ] Rollback is possible: keep the previous image tagged (e.g. `guessdle-api:previous`) or record the previous commit, so `git checkout <sha> && ./deploy/start.sh` (or retagging) restores it. A schema migration that is not backward compatible makes rollback unsafe; see below.
- [ ] Zero downtime on one host is optional for a hobby site. If wanted: recreate only changed services (`up -d --no-deps --wait api`), or use a scale-to-2-then-remove-old rollout (docker-rollout pattern), which requires no `container_name`/`ports` on that service and a proxy that resolves the service name per request.
- [ ] `concurrency: deploy-home` with `cancel-in-progress: false` so two deploys never interleave (already in place).

## Database migrations during deploys

- [ ] Migrations run before the new api serves traffic (api runs them at startup and only then answers `/api/health`).
- [ ] Use expand / migrate / contract (parallel change): add new columns or tables in one release, move code and data over, and drop the old shape only in a later release. Every migration must work with both the old and the new api code, so a rollback or a crash-looping new api never meets a schema it cannot read.
- [ ] Avoid long locks in a migration (large table rewrites, non-concurrent index builds on big tables); the api is down while it runs.
- [ ] Take or confirm a fresh dump before a risky migration (`/backups/status.json` `lastDump.ok` and time).

## Postgres backups and upgrades

- [ ] 3-2-1: three copies, two media types, one off-site (CISA). Today dumps live in the `backups` volume on the same disk as `db-data` (no off-site copy, accepted in ADR 0009); an encrypted off-site copy (rclone/restic to another machine or bucket) is the gap. Dumps hold emails: encrypt anything that leaves the host.
- [ ] Keep at least seven days of rollback (14 daily + 8 weekly today) and test restores on a schedule (the weekly restore test). Alert when a dump or restore test fails, not only show it in the admin panel.
- [ ] `pg_dump -Fc` gives daily logical snapshots (up to 24 h of loss). Continuous WAL archiving plus `pg_basebackup` gives point-in-time recovery, but needs `wal_level=replica`, `archive_mode=on`, an `archive_command` that refuses to overwrite, monitoring of the archiver (a failing archive fills `pg_wal/`), and off-server storage. Not worth it unless the loss window must shrink.
- [ ] Minor upgrades (17.x to 17.y): bump the image and restart; the data format does not change.
- [ ] Major upgrades (17 to 18): the data directory is not compatible. Dump with the newer version's `pg_dump`/`pg_dumpall`, restore into a fresh volume, read every intervening release's Migration notes, and test the app first. Postgres 18+ images moved the volume to `/var/lib/postgresql` with `PGDATA=/var/lib/postgresql/18/docker`; update the mount when crossing that line.

## nginx (`deploy/nginx.conf`)

- [ ] Hashed assets (`/dist/`) get `Cache-Control: public, max-age=31536000, immutable`; the shell and unhashed files get `no-cache` (already in place).
- [ ] `add_header` is inherited from the outer level only if the current level (location or `if`) has no `add_header` of its own. Any location that sets one must repeat every server-level header (cache and security headers alike); use `always` for headers that should also go out on 4xx/5xx.
- [ ] Security headers (OWASP): `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY` or CSP `frame-ancestors 'none'`, a minimal `Permissions-Policy`, HSTS once HTTPS is certain (the tunnel terminates TLS), `server_tokens off`, and Express's `X-Powered-By` disabled. Do not set `X-XSS-Protection` (or set `0`).
- [ ] Compression: nginx's `gzip` compresses only `text/html` unless `gzip_types` lists more, and skips proxied requests by default. Cloudflare already compresses text types to visitors (and asks the origin for br/gzip), so origin gzip mainly saves tunnel bandwidth; `gzip_static on` with build-time `.gz` files is the cheap way if wanted.
- [ ] Body limits per location (`client_max_body_size 10k` on `/api/`, `5m` on uploads) and `limit_req` zones keyed on the real client IP (`real_ip_header CF-Connecting-IP` trusted only from private ranges).
- [ ] Access logs carry no query strings, referers, tokens or emails (the `noquery` format), since the Server logs workflow is public.
- [ ] Validate every edit: `docker run --rm -v "$PWD/deploy/nginx.conf:/etc/nginx/conf.d/default.conf:ro" --add-host api:127.0.0.1 nginx nginx -t`. Routes must match `ROUTES` in `scripts/server.mjs`.

## Cloudflare tunnel

- [ ] Tunnel health (Healthy / Degraded / Down / Inactive) only covers cloudflared's link to Cloudflare, not whether nginx or the api answers. Monitor the site itself too.
- [ ] cloudflared exposes Prometheus metrics at `/metrics` and readiness at `/ready` on its metrics port (containers bind `0.0.0.0`); turn on Cloudflare's tunnel health notifications (email or webhook).
- [ ] One tunnel service per host; replicas on other hosts give failover, which a single home server does not need. Keep the ingress rule pointing at `http://guessdle-server:8080` with a catch-all `http_status:404` last.
- [ ] `cloudflared tunnel diag` bundles logs and metrics when debugging "Bad gateway" (also check both containers share `immich_default`).

## GitHub Actions (`.github/workflows/`)

- [ ] Least privilege: top-level `permissions: contents: read`, raised per job only when needed (in place in all three workflows).
- [ ] Pin third-party actions to a full-length commit SHA (with a `# v7` comment), checked against the action's own repo; tags can be moved. Enable Dependabot for `github-actions` (and `docker`, `npm`) so pins stay current; Dependabot alerts do not cover SHA-pinned actions, version updates do.
- [ ] Untrusted input (PR titles, branch names, `inputs.*`) reaches shell only through `env:`, never `${{ }}` inside `run:` (`server-logs.yml` already passes `LINES` via env).
- [ ] Self-hosted runner on a public repo: anyone who can open a PR could run code on it if a workflow lets PR events reach it. Keep every `runs-on: [self-hosted, home-server]` job limited to `push` on `prod` or `workflow_dispatch`; require approval for fork PR runs (Settings, Actions); review any PR that touches `.github/workflows/` before approving its run; run the runner as a non-admin user.
- [ ] Secrets: one value per secret, never in plaintext in workflows; `::add-mask::` for sensitive non-secret values; delete runs whose logs leaked something (Server logs runs always).

## Monitoring (hobby scale)

- [ ] External uptime check on `https://guessdle.niki.casa/api/health` from outside the home network (a free uptime service, or Cloudflare health notifications), so a dead host, tunnel or api pages someone.
- [ ] Dead man's switch for the backup loop: ping a heartbeat URL (Healthchecks-style: ping on success, grace time longer than the job) after each successful dump, so a silently stopped sidecar alerts.
- [ ] Watch disk space on the Docker data root (images, json-file logs, `backups`, WAL); prune old images (`docker image prune`) after deploys.

## Sources

- Docker, Building best practices: https://docs.docker.com/build/building/best-practices/
- Docker, Dockerfile reference (HEALTHCHECK): https://docs.docker.com/reference/dockerfile.md
- Docker, Control startup and shutdown order in Compose: https://docs.docker.com/compose/how-tos/startup-order/
- Docker, Start containers automatically (restart policies): https://docs.docker.com/engine/containers/start-containers-automatically/
- Docker, JSON File logging driver: https://docs.docker.com/engine/logging/drivers/json-file/
- Docker, Manage secrets securely in Docker Compose: https://docs.docker.com/compose/how-tos/use-secrets/
- Postgres Docker Official Image: https://hub.docker.com/_/postgres
- nodejs/docker-node, Docker and Node.js Best Practices: https://github.com/nodejs/docker-node/blob/main/docs/BestPractices.md
- PostgreSQL 17, Upgrading a PostgreSQL Cluster: https://www.postgresql.org/docs/17/upgrading.html
- PostgreSQL 17, Continuous Archiving and PITR: https://www.postgresql.org/docs/17/continuous-archiving.html
- NGINX, Compression and Decompression: https://docs.nginx.com/nginx/admin-guide/web-server/compression/
- nginx trac #2059 (add_header inheritance): https://trac.nginx.org/nginx/ticket/2059
- OWASP, HTTP Headers Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Headers_Cheat_Sheet.html
- Cloudflare, How Cloudflare compresses content: https://developers.cloudflare.com/speed/optimization/content/brotli/content-compression/
- Cloudflare Tunnel, Monitoring: https://developers.cloudflare.com/tunnel/monitoring/index.md
- Cloudflare Tunnel, Availability and failover (replicas): https://developers.cloudflare.com/cloudflare-one/connections/connect-apps/run-tunnel/deploy-cloudflared-replicas/
- GitHub, Secure use reference (Actions hardening): https://docs.github.com/en/actions/reference/security/secure-use
- GitHub, Approve workflow runs from forks: https://docs.github.com/en/actions/how-tos/manage-workflow-runs/approve-runs-from-forks
- Martin Fowler, Parallel Change: https://www.martinfowler.com/bliki/ParallelChange.html
- docker-rollout: https://docker-rollout.wowu.dev/
- CISA, Back Up Business Data (3-2-1): https://www.cisa.gov/back-business-data
- Healthchecks docs, Monitoring cron jobs: https://healthchecks.sre.cfainstitute.org/docs/monitoring_cron_jobs/
