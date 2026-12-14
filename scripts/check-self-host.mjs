#!/usr/bin/env node
// Keeps one repo safe to fork while it also runs the hosted ledachat.com.
//
// 1. Every environment variable the code reads is documented in
//    apps/web/.env.example, so a self-hoster can see it and leave it empty.
// 2. No hosted account IDs are written into the code. Hosted-only services
//    (Crisp, GTM, PostHog, Slack, Stripe...) must read their ID from an env
//    variable and stay off when it's empty.
//
// Run with `node scripts/check-self-host.mjs`. CI runs it on every PR.

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const SOURCE_DIRS = ["apps/web/src", "apps/landing-page/src", "packages/ui/src"];
const EXTENSIONS = /\.(ts|tsx|js|mjs|jsx)$/;
const SKIP_FILE = /\.test\.(ts|tsx)$/;

// Set by Node, Next.js or Vercel, never by whoever deploys.
const PLATFORM_VARS = new Set(["NODE_ENV", "NEXT_RUNTIME", "NEXT_PHASE", "VERCEL", "VERCEL_ENV", "VERCEL_URL", "VERCEL_PROJECT_PRODUCTION_URL"]);
// Read by the code but only meaningful to the LedaChat team's own tooling.
const INTERNAL_VARS = new Set(["BLOG_INCLUDE_DRAFTS"]);

// IDs that belong to one account. Placeholders like GTM-XXXXXXX don't match.
const HOSTED_ID_PATTERNS = [
  { name: "Crisp website ID", pattern: /CRISP_WEBSITE_ID\s*=\s*["'`][0-9a-f-]{36}["'`]/i },
  { name: "Google Tag Manager ID", pattern: /\bGTM-(?!X{4,})[A-Z0-9]{6,8}\b/ },
  { name: "Google Analytics ID", pattern: /["'`]G-(?!X{4,})[A-Z0-9]{8,12}["'`]/ },
  { name: "PostHog project token", pattern: /\bphc_[A-Za-z0-9]{20,}\b/ },
  { name: "Slack webhook", pattern: /hooks\.slack\.com\/services\/T[A-Z0-9]+\/B[A-Z0-9]+\/[A-Za-z0-9]+/ },
  { name: "Stripe live key", pattern: /\b(sk|rk|pk)_live_[A-Za-z0-9]{16,}\b/ },
  { name: "Stripe price or product ID", pattern: /\b(price|prod)_[A-Za-z0-9]{14,}\b/ },
  { name: "Adeli live key", pattern: /\brk_live_[A-Za-z0-9]{16,}\b/ },
];

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === ".next") continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, out);
    else if (EXTENSIONS.test(name) && !SKIP_FILE.test(name)) out.push(path);
  }
  return out;
}

const documented = new Set(
  readFileSync(join(root, "apps/web/.env.example"), "utf8")
    .split("\n")
    .map((line) => line.match(/^([A-Z0-9_]+)=/)?.[1])
    .filter(Boolean),
);

const problems = [];
const files = SOURCE_DIRS.flatMap((dir) => walk(join(root, dir)));

for (const file of files) {
  const text = readFileSync(file, "utf8");
  const where = relative(root, file);
  for (const [, name] of text.matchAll(/process\.env\.([A-Z0-9_]+)/g)) {
    if (!PLATFORM_VARS.has(name) && !INTERNAL_VARS.has(name) && !documented.has(name)) {
      problems.push(`${where}: reads ${name}, which apps/web/.env.example doesn't list. Add it there (empty, with a comment), and to README.md if forks may need it.`);
    }
  }
  for (const { name, pattern } of HOSTED_ID_PATTERNS) {
    const match = text.match(pattern);
    if (match) problems.push(`${where}: hardcoded ${name} (${match[0]}). Read it from an env variable and turn the feature off when it's empty.`);
  }
}

if (problems.length) {
  console.error(`Self-host check failed:\n\n${[...new Set(problems)].map((p) => `- ${p}`).join("\n")}\n`);
  process.exit(1);
}
console.log(`Self-host check passed (${files.length} files).`);
