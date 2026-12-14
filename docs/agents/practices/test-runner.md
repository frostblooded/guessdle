# Test-runner practices

Best practices for the test-runner role (`.claude/agents/test-runner.md`): how to run the narrowest useful set of Guessdle's tests, read failures fast, tell flaky from real, and report. Distilled from the sources at the end and checked against `package.json`, `vitest.config.ts` and `tests/e2e/playwright.config.ts`. `CLAUDE.md` wins on any conflict. Researched 2026-12-14.

## Pick the level

Push each check as low as it can go: many fast small tests, few slow broad ones; if an e2e test finds a bug no lower test catches, add the lower test (Fowler/Vocke). Big tests are where flakiness lives: at Google 0.5% of small tests were flaky against 14% of large ones, and size predicted flakiness better than the tool (Google Testing Blog, 2017).

| Change                                                              | Run first                                                               | Then                       |
| ------------------------------------------------------------------- | ----------------------------------------------------------------------- | -------------------------- |
| Pure rule in `src/game` (grading, Board, Blur, stats, slugs, dates) | unit `tests/*.test.ts`, incl. `tests/properties-*.test.ts` (fast-check) | `npm test`                 |
| React component or page behaviour                                   | ui `tests/ui/*.test.tsx` (jsdom, Testing Library)                       | e2e spec of that feature   |
| API route, SQL, migration, auth, uploads                            | integration `tests/integration/*.test.ts` (real Postgres)               | e2e spec if the UI uses it |
| Routing, server wiring, layout, cross-page flow                     | e2e spec (`tests/e2e/*.spec.ts`)                                        | `npm run check`            |
| Types or lint only                                                  | `npm run typecheck`, `npx eslint <files>`                               | `npm test`                 |

`docs/features.md` maps each feature to its unit, UI and e2e tests, so use it to find the specs for a change. Before a commit, run `npm run check` in full, whatever narrow runs came first.

## Exact commands for narrow runs

All from the repo root. Run them in the foreground with a timeout and send the output to a file, e.g. `> /tmp/run.log 2>&1; tail -60 /tmp/run.log`.

| Goal                                 | Command                                                                                                               |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| Everything CI runs                   | `npm run check` (lint, format, dup, model, `npm test`, integration, e2e)                                              |
| Unit + UI, as CI                     | `npm test` (type-checks `tsc`, `tests/ui`, `tsconfig.test.json` first, then `vitest run --project unit --project ui`) |
| One unit file                        | `npx vitest run --project unit tests/slug.test.ts`                                                                    |
| One UI file                          | `npx vitest run --project ui tests/ui/guess-box.test.tsx`                                                             |
| One test by name                     | add `-t "regexp on full test name"`                                                                                   |
| One test by line                     | `npx vitest run tests/slug.test.ts:42` (full path needed)                                                             |
| Tests touched by uncommitted changes | `npx vitest run --project unit --project ui --changed` (or `--changed origin/master`)                                 |
| Tests importing a source file        | `npx vitest related --run src/game/board.ts` (static imports only)                                                    |
| All integration                      | `npm run test:integration` (Docker: one Postgres container, a database per file)                                      |
| One integration file                 | `npx vitest run --project integration tests/integration/game.test.ts`                                                 |
| All e2e                              | `npm run test:e2e` (builds `dist/`, type-checks `tests/e2e`, then Playwright)                                         |
| One e2e spec / test                  | `npm run test:e2e -- guess-flow.spec.ts` or `-- guess-flow.spec.ts:51` or `-- -g "title regexp"`                      |
| Re-run e2e without rebuilding        | `npx playwright test -c tests/e2e guess-flow.spec.ts` (only if `dist/` is fresh)                                      |
| Re-run only last e2e failures        | `npx playwright test -c tests/e2e --last-failed` (reads `test-results/.last-run.json` at the repo root)               |
| One CI e2e shard                     | `npm run test:e2e -- --shard=1/2`                                                                                     |
| Replay a fuzz failure                | `FUZZ_SEED=123 FUZZ_STEPS=80 npm run test:e2e -- fuzz.spec.ts`                                                        |
| List without running                 | `npx vitest list --project unit`, `npx playwright test -c tests/e2e --list`                                           |

Notes:

- `npx vitest run <file>` skips the type-check that `npm test` does; it is for iterating, not a verdict.
- Locally the e2e config reuses any server already on `E2E_PORT` (default 8081). A stale one there means a stale build or database; set `E2E_PORT=8091` when another run or agent might be using 8081.
- Locally e2e runs with 0 retries and the `list` reporter; CI uses 1 retry and the `github` reporter. Traces are kept for failed tests (`trace: "retain-on-failure"`) under `test-results/`; open one with `npx playwright show-trace test-results/<test>/trace.zip`. Passing `--trace off` throws that evidence away, so keep it on when a run might fail.
- Integration and e2e need Docker. In cloud sessions `.claude/hooks/cloud-setup.mjs` exports `PW_CHROMIUM_PATH`, `TESTCONTAINERS_RYUK_DISABLED` and `SKIP_BACKUP_IMAGE_TEST` (the one deliberate skip: `tests/integration/backup.test.ts`'s image build).

## Read failures fast

1. Find the first failure, not the last. Later failures are often follow-ons (a Playwright worker restarts after any failure; a broken setup fails everything after it).
2. Sort the failure by kind: a type or compile error (fix-level, not a test result), an assertion with expected vs received, a timeout (something never appeared: read the locator and the trace), or an infrastructure error (Docker, port in use, container start, Chromium launch).
3. For e2e, open the trace: the actions, DOM snapshots, console and network show what the page did at the failing step. A 5xx or console error in the trace usually names the real cause.
4. For a fast-check failure, record the shrunk counterexample, `seed` and `path`; replay with `fc.assert(prop, { seed, path })`.
5. Map it to source: the stack frame in `src/` or the assertion's `file:line`, and what changed there (`git diff`).

## Flaky or real?

Playwright reports `passed`, `flaky` (failed, then passed on a retry) and `failed` (failed every try). A flaky result is a finding to report, not a pass.

1. Re-run only the failing test once, as it ran: `npx playwright test -c tests/e2e <spec>:<line>` or `npx vitest run <file> -t "<name>"`.
2. Fails again with the same error: real. Report it.
3. Passes on re-run: suspected flaky. To confirm, stress it alone: `npx playwright test -c tests/e2e <spec>:<line> --repeat-each=10 --retries=0`. Failures only under parallel load (passes with `--workers=1`) point to shared state between tests.
4. Fails on `master` too (or with your change stashed): pre-existing, not caused by the change. Say so.

Never: retry until green, add or raise `retries`, add `test.skip`/`.only`/`fixme`, loosen or delete an assertion, raise timeouts to hide a slow path, add `waitForTimeout`/sleeps, or use `force: true` clicks. Google found that auto-rerun and quarantine schemes train people to ignore flakiness and can mask real race conditions. This role reports. It does not change tests.

## Common e2e flake causes in this stack

- **Shared state:** all e2e workers hit one server and one Postgres (`fullyParallel: true`). A test that assumes a global count, list order or "the only game" breaks under parallel runs. Fix: create its own data, assert on its own rows.
- **Random Daily Answer:** it is random per run, so tests learn it through the API (`findAnswerName` in `tests/e2e/helpers.ts`). Hard-coding an answer is a bug.
- **Checking before the app is ready:** `expect(await x.isVisible()).toBe(true)` checks once. Web-first `await expect(locator).toBeVisible()` retries. Wait for the state change (e.g. `#loading-state` hidden, the input clearing) rather than a time.
- **Missing `await`:** an un-awaited Playwright call races the next step. The repo's ESLint uses `tseslint.configs.recommended`, which does not include `no-floating-promises`, so lint will not catch it.
- **Overlays and animation:** the click hits a dialog or a moving element. Actionability checks (visible, stable, receives events, enabled) wait for them; `force` skips them and hides the bug.
- **Time and order:** dates near midnight or depending on test order (Google 2020 lists both). Each test sets up its own state in `beforeEach`.
- **Infrastructure:** container start, port collisions, low memory. Fails across unrelated tests at once; rerun the run after fixing the environment, and report it as infrastructure.

## Report

First line: **All passed** (command, counts) or **N failed** (command). For each failure: test name and file, the error in one or two lines (expected vs received, or the timeout's locator), the likely cause at `file:line`, and whether it failed again on the re-run (`real` / `flaky: passed on re-run` / `pre-existing on master`). Mention skipped tests other than the known backup-image skip. Under 300 words; point at the log file and trace paths instead of pasting them. In CI, the `github` reporter already turns failures into annotations on the PR, so look there first.

## Sources

- Playwright, Best Practices: https://playwright.dev/docs/best-practices
- Playwright, Retries: https://playwright.dev/docs/test-retries
- Playwright, Command line: https://playwright.dev/docs/test-cli
- Playwright, Trace viewer: https://playwright.dev/docs/trace-viewer
- Playwright, Auto-waiting: https://playwright.dev/docs/actionability
- Playwright, Test configuration: https://playwright.dev/docs/test-configuration
- Playwright, TestProject (outputDir default): https://playwright.dev/docs/api/class-testproject
- Vitest, Command Line Interface: https://vitest.dev/guide/cli.html
- fast-check, Read test reports: https://fast-check.dev/docs/tutorials/quick-start/read-test-reports/
- Docker blog, Testcontainers best practices: https://www.docker.com/blog/testcontainers-best-practices/
- Google Testing Blog, Flaky Tests at Google and How We Mitigate Them (2016): https://testing.googleblog.com/2016/05/flaky-tests-at-google-and-how-we.html
- Google Testing Blog, Where do our flaky tests come from? (2017): https://testing.googleblog.com/2017/04/where-do-our-flaky-tests-come-from.html
- Google Testing Blog, Test Flakiness (2020): https://testing.googleblog.com/2020/12/test-flakiness-one-of-main-challenges.html
- Ham Vocke on martinfowler.com, The Practical Test Pyramid: https://martinfowler.com/articles/practical-test-pyramid.html
- Kent C. Dodds, The Testing Trophy and Testing Classifications: https://kentcdodds.com/blog/the-testing-trophy-and-testing-classifications
- Kent C. Dodds, Write tests. Not too many. Mostly integration.: https://kentcdodds.com/blog/write-tests
- GitHub Docs, Workflow commands: https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-commands
