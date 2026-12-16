#!/usr/bin/env node
/**
 * Builds the static export for Hostinger into dist/.
 *
 * The pages are a plain `output: "export"`. The one thing that needs a server,
 * the Midtrans donation endpoint, is PHP in deploy/api/; it is copied into
 * dist/api/ together with the package list it prices donations from. Apache /
 * LiteSpeed config comes from deploy/*.htaccess.
 *
 * Anything under src/ that needs a Node runtime at request time (an
 * `src/app/api` route handler, for instance) would fail the export, so such
 * paths are listed in SERVER_ONLY and staged out for the duration of the build.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const staging = path.join(root, ".static-export-staging");

// Paths kept out of the export because they need a Node runtime.
const SERVER_ONLY = ["src/app/api"];

const moved = [];

function stashServerOnlyPaths() {
  fs.rmSync(staging, { recursive: true, force: true });
  for (const rel of SERVER_ONLY) {
    const from = path.join(root, rel);
    if (!fs.existsSync(from)) continue;
    const to = path.join(staging, rel);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.renameSync(from, to);
    moved.push({ from, to });
    console.log(`  staged out ${rel}`);
  }
}

function restoreServerOnlyPaths() {
  for (const { from, to } of moved.reverse()) {
    fs.mkdirSync(path.dirname(from), { recursive: true });
    fs.renameSync(to, from);
  }
  fs.rmSync(staging, { recursive: true, force: true });
}

function run(cmd, args, env) {
  execFileSync(cmd, args, {
    stdio: "inherit",
    env: { ...process.env, ...env },
  });
}

console.log("Staging out the server-only routes...");
stashServerOnlyPaths();

try {
  run("pnpm", ["exec", "next", "build"], { STATIC_EXPORT: "true" });
} finally {
  // Runs even if the build throws, so a failure never leaves the tree gutted.
  console.log("Restoring the server-only routes...");
  restoreServerOnlyPaths();
}

const out = path.join(root, "out");
if (!fs.existsSync(path.join(out, "index.html"))) {
  throw new Error("out/index.html missing — the export did not produce a site");
}

// Next ignores next.config's headers() under `output: "export"`, so Apache
// carries the security and cache headers instead.
fs.copyFileSync(
  path.join(root, "deploy/.htaccess"),
  path.join(out, ".htaccess"),
);

// Year-long caching for the folders whose files are never edited in place.
for (const dir of ["videos", "images", "archive"]) {
  if (fs.existsSync(path.join(out, dir))) {
    fs.copyFileSync(
      path.join(root, "deploy/immutable.htaccess"),
      path.join(out, dir, ".htaccess"),
    );
  }
}

// The PHP donation endpoint and the package list it prices from.
const api = path.join(out, "api");
fs.mkdirSync(api, { recursive: true });
for (const file of fs.readdirSync(path.join(root, "deploy/api"))) {
  if (file.endsWith(".php")) {
    fs.copyFileSync(path.join(root, "deploy/api", file), path.join(api, file));
  }
}
fs.copyFileSync(
  path.join(root, "src/data/donation-packages.json"),
  path.join(api, "donation-packages.json"),
);

const dist = path.join(root, "dist");
fs.rmSync(dist, { recursive: true, force: true });
fs.renameSync(out, dist);

// This build generated .next/types from a tree with the server routes removed,
// so a later `pnpm typecheck` would see route unions that disagree with the
// dev server's. Drop them and let the next dev/build regenerate.
fs.rmSync(path.join(root, ".next/types"), { recursive: true, force: true });

const pages = fs
  .readdirSync(dist, { recursive: true })
  .filter((f) => String(f).endsWith(".html")).length;
console.log(`\nExported ${pages} HTML files into dist/`);
