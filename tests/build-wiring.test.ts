import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { describe, it } from "vitest";

const read = (path: string): string =>
  readFileSync(join(import.meta.dirname, "..", path), "utf8");

// One prod build into a temp folder, shared by the tests that read its output
let prodOut: string | undefined;
function prodBuild(): string {
  if (prodOut === undefined) {
    prodOut = mkdtempSync(join(tmpdir(), "petdle-prod-"));
    execFileSync(
      process.execPath,
      [
        "node_modules/vite/bin/vite.js",
        "build",
        "--outDir",
        prodOut,
        "--emptyOutDir",
        "--logLevel",
        "error",
      ],
      { cwd: join(import.meta.dirname, "..") },
    );
  }
  return prodOut;
}

describe("build output is wired through the pages and the deploy", () => {
  it("index.html is the one page: the app shell loading src/main.tsx", () => {
    const html: string = read("index.html");
    assert.ok(html.includes(`"/src/main.tsx"`));
    assert.match(html, /<div id="root"><\/div>/);
    // The API swaps these two for a game's own (src/server/routes/shell.ts)
    assert.match(html, /<title>Guessdle<\/title>\s*<meta\s+name="description"/);
  });

  it("no other HTML page is left in the repo root", () => {
    const pages = readdirSync(join(import.meta.dirname, "..")).filter((f) =>
      f.endsWith(".html"),
    );
    assert.deepEqual(pages, ["index.html"]);
  });

  it("dist is gitignored", () => {
    assert.ok(read(".gitignore").split(/\r?\n/).includes("/dist"));
  });

  it("prod build hashes asset names and rewrites the shell to match", () => {
    const out = prodBuild();
    const prodHtml: string = readFileSync(join(out, "index.html"), "utf8");
    const refs: string[] = [
      ...prodHtml.matchAll(/"\/dist\/(assets\/[\w-]+-[\w-]{8}\.(?:js|css))"/g),
    ].map((m) => m[1]!);
    assert.ok(refs.some((r) => r.endsWith(".js")));
    assert.ok(refs.some((r) => r.endsWith(".css")));
    for (const ref of refs) {
      assert.ok(existsSync(join(out, ref)), ref);
    }
    assert.ok(!prodHtml.includes('"/src/'));
  });

  it("the prod bundle holds no answer or Answer Sequence code, only the grade call", () => {
    const assets = join(prodBuild(), "assets");
    const js: string = readdirSync(assets)
      .filter((f) => f.endsWith(".js"))
      .map((f) => readFileSync(join(assets, f), "utf8"))
      .join("");
    assert.match(js, /[/]grade/);
    assert.ok(!js.includes("seedrandom"), "seeded random is not bundled");
    assert.ok(!js.includes("2026-10-16"), "no backfilled answers");
    assert.ok(!js.includes("daily_answers"));
  });

  it("nginx serves the app shell at each app route and as the 404 page", () => {
    const conf: string = read("deploy/nginx.conf");
    assert.match(conf, /location = \/ \{[^}]*try_files \/index\.html =404;/);
    assert.match(
      conf,
      /location ~ \^\/\(login\|verify\|admin\|how-to-play\|create\|my-games\|profile\|settings\|friends\|privacy\)\$ \{[^}]*try_files \/index\.html =404;/,
    );
    assert.match(
      conf,
      /location ~ \^\/\(u\/\[a-z0-9_\]\+\|p\/\[0-9\]\+\(\/edit\)\?\)\$ \{[^}]*try_files \/index\.html =404;/,
    );
    assert.match(conf, /error_page 404 \/index\.html;/);
    assert.match(conf, /location = \/index\.html \{\s*internal;/);
  });

  it("nginx proxies /g/<slug> to the API for meta injection", () => {
    const conf: string = read("deploy/nginx.conf");
    assert.match(
      conf,
      /location ~ \^\/g\/\[\^\/\]\+\$ \{[^}]*proxy_pass http:\/\/api:3000;/,
    );
  });

  it("nginx serves /g/<slug>/edit and /g/<slug>/import from the app shell", () => {
    const conf: string = read("deploy/nginx.conf");
    assert.match(
      conf,
      /location ~ \^\/g\/\[\^\/\]\+\/\(edit\|import\)\$ \{[^}]*try_files \/index\.html =404;/,
    );
  });

  it("nginx serves the past days list and archive days from the app shell", () => {
    const conf: string = read("deploy/nginx.conf");
    assert.match(
      conf,
      /location ~ \^\/g\/\[\^\/\]\+\/\(days\|day\/\[0-9\]\+\)\$ \{[^}]*try_files \/index\.html =404;/,
    );
  });

  it("nginx serves /party and /party/<CODE> with the app shell", () => {
    const conf: string = read("deploy/nginx.conf");
    assert.match(
      conf,
      /location ~ \^\/party\(\/\[A-Za-z\]\+\)\?\$ \{[^}]*try_files \/index\.html =404;/,
    );
  });

  it("nginx upgrades party sockets to WebSockets", () => {
    const conf: string = read("deploy/nginx.conf");
    const block =
      /location ~ \^\/api\/parties\/\[\^\/\]\+\/socket\$ \{([^}]*)\}/.exec(
        conf,
      );
    assert.ok(block, "socket location");
    assert.match(block[1]!, /proxy_http_version 1\.1;/);
    assert.match(block[1]!, /proxy_set_header Upgrade \$http_upgrade;/);
    assert.match(block[1]!, /proxy_set_header Connection "upgrade";/);
    assert.match(block[1]!, /proxy_pass http:\/\/api:3000;/);
  });

  it("nginx revalidates by default and caches dist/ forever", () => {
    const conf: string = read("deploy/nginx.conf");
    assert.match(conf, /add_header Cache-Control "no-cache"/);
    assert.match(conf, /location \/dist\/ \{[^}]*max-age=31536000, immutable/);
  });

  it("nginx access log leaves out query strings and referers", () => {
    const conf: string = read("deploy/nginx.conf");
    const format = /log_format noquery ([^;]+);/.exec(conf);
    assert.ok(format);
    assert.doesNotMatch(
      format[1]!,
      /\$request_uri|\$request |\$args|\$query_string|\$http_referer/,
    );
    assert.match(conf, /access_log \S+ noquery;/);
  });

  it("every prod service rotates its Docker logs, so logged IPs age out", () => {
    const compose = read("deploy/compose.prod.yaml");
    assert.match(
      compose,
      /^x-logging: &logging\n {2}driver: json-file\n {2}options:\n {4}max-size: 10m\n {4}max-file: "3"$/m,
    );
    const services = compose.split(/^services:$/m)[1]!.split(/^volumes:$/m)[0]!;
    const names = [...services.matchAll(/^ {2}([a-z]+):$/gm)].map((m) => m[1]);
    assert.deepEqual(names, ["web", "api", "db", "backup"]);
    for (const name of names) {
      assert.match(
        services,
        new RegExp(`^ {2}${name}:\\n {4}logging: \\*logging$`, "m"),
      );
    }
  });

  it("a deploy fails when the API never gets healthy", () => {
    assert.match(
      read("deploy/start.sh"),
      /compose\.prod\.yaml up -d --build --wait --wait-timeout \d+/,
    );
    const api = read("deploy/compose.prod.yaml").split(/^ {2}api:$/m)[1]!;
    assert.match(
      api.split(/^ {2}db:$/m)[0]!,
      /healthcheck:[\s\S]*\/api\/health/,
    );
  });

  it("the API image copies every module the API imports", () => {
    // The api stage's `COPY src/... ./src/...` lines: the only source the image has
    const stage = read("Dockerfile").split(/^FROM .* AS api$/m)[1]!;
    const copied = [...stage.matchAll(/^COPY (src\/\S+) /gm)].map((m) => m[1]!);
    assert.ok(copied.length > 0);
    const root = join(import.meta.dirname, "..");
    const seen = new Set<string>();
    const walk = (file: string): void => {
      if (seen.has(file)) {
        return;
      }
      seen.add(file);
      const code = read(file);
      for (const [, spec] of code.matchAll(
        /(?:from|import\()\s*"(\.[^"]+)"/g,
      )) {
        walk(relative(root, resolve(root, dirname(file), spec!)));
      }
    };
    walk("src/server/main.ts");
    const missing = [...seen].filter(
      (f) => !copied.some((dir) => f.startsWith(`${dir}/`)),
    );
    // A shared module the server uses belongs in src/game (or the Dockerfile copies it)
    assert.deepEqual(missing, []);
  });
});
