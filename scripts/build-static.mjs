#!/usr/bin/env node
/**
 * Builds the cPanel static export into dist/.
 *
 * The crowdfunding section is held back from this export: it is staged out of
 * the tree for the duration of the build and put back afterwards, and the
 * navbar tab is compiled out via NEXT_PUBLIC_CROWDFUNDING_ENABLED=false rather
 * than pointing visitors at a 404. The section used to need a Node runtime
 * (route handlers and a per-request page); both pages are static now, so it
 * can join the export by dropping it from SERVER_ONLY and that override.
 *
 * Anything that does need a Node runtime at request time (an `src/app/api`
 * route handler, for instance) must be listed in SERVER_ONLY too, or Next fails
 * the export.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const staging = path.join(root, ".static-export-staging");

// Paths kept out of the export: server-only code, plus /crowdfunding (see above).
const SERVER_ONLY = ["src/app/api", "src/app/crowdfunding"];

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
  run("pnpm", ["exec", "next", "build"], {
    STATIC_EXPORT: "true",
    // The tab would 404 on a host that has no /crowdfunding.
    NEXT_PUBLIC_CROWDFUNDING_ENABLED: "false",
  });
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
