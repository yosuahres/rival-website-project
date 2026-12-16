#!/usr/bin/env node
/**
 * Serves deploy/api/ (the PHP donation endpoint) on 127.0.0.1:8000 for local
 * development. `next dev` proxies /api/* here (see next.config.ts), so the page
 * calls the same /api/donate.php it will call on Hostinger.
 *
 * Midtrans sandbox keys are read from .env.local (MIDTRANS_SERVER_KEY,
 * MIDTRANS_CLIENT_KEY) and handed to PHP as environment variables.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";

for (const file of [".env.local", ".env"]) {
  if (fs.existsSync(file)) process.loadEnvFile(file);
}

if (!process.env.MIDTRANS_SERVER_KEY || !process.env.MIDTRANS_CLIENT_KEY) {
  console.warn(
    "MIDTRANS_SERVER_KEY / MIDTRANS_CLIENT_KEY are not set in .env.local — " +
      "donate.php will answer 503 until they are.",
  );
}

const php = spawn("php", ["-S", "127.0.0.1:8000", "-t", "deploy/api"], {
  stdio: "inherit",
  env: process.env,
});
php.on("exit", (code) => process.exit(code ?? 0));
