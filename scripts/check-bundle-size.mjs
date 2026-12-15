// Performance budget: fails if the JavaScript a page loads on first visit
// (every <script src> in its prerendered HTML, gzipped) grows past a budget.
// Run after `pnpm build`; CI runs it in the "Next build & Playwright E2E" job.
//
// Deterministic on purpose: a Lighthouse score swings several points between
// runs on a shared CI machine, a byte count doesn't. First-load JS is what
// drives Total Blocking Time and, under Lighthouse's simulated throttling,
// LCP (see docs/performance.md).
//
// When a change legitimately needs more room, raise the budget here in the
// same PR and say why.
import { appendFileSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const root = process.cwd();
const nextDir = join(root, ".next");

/** Budget in KiB of gzipped first-load JS, per page. */
const PAGES = [
  { path: "/en", html: "server/app/en.html", budgetKiB: 190 },
  { path: "/es", html: "server/app/es.html", budgetKiB: 190 },
  { path: "/en/png-to-jpg", html: "server/app/en/png-to-jpg.html", budgetKiB: 190 },
];

const kib = (bytes) => (bytes / 1024).toFixed(1);

function firstLoadScripts(html) {
  const scripts = [];
  for (const [tag, src] of html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*>/g)) {
    // Legacy polyfills are `nomodule`: modern browsers never download them.
    if (/\bnoModule\b/i.test(tag)) continue;
    scripts.push(src);
  }
  return [...new Set(scripts)];
}

let failed = false;
const rows = [];

for (const page of PAGES) {
  const html = readFileSync(join(nextDir, page.html), "utf8");
  const scripts = firstLoadScripts(html);
  let total = 0;
  for (const src of scripts) {
    const file = join(nextDir, decodeURIComponent(src.replace(/^\/_next\//, "")));
    total += gzipSync(readFileSync(file), { level: 9 }).length;
  }
  const over = total > page.budgetKiB * 1024;
  failed ||= over;
  rows.push({ ...page, scripts: scripts.length, total, over });
}

const lines = [
  "| Page | Scripts | First-load JS (gzip) | Budget | |",
  "| --- | ---: | ---: | ---: | --- |",
  ...rows.map(
    (r) =>
      `| \`${r.path}\` | ${r.scripts} | ${kib(r.total)} KiB | ${r.budgetKiB} KiB | ${r.over ? "❌ over budget" : "✅"} |`
  ),
];
console.log(lines.join("\n"));
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(
    process.env.GITHUB_STEP_SUMMARY,
    `### First-load JS budget\n\n${lines.join("\n")}\n`
  );
}

if (failed) {
  console.error(
    "\nFirst-load JS is over budget. Load what isn't needed for the first render " +
      "on demand (next/dynamic or import()), or raise the budget in " +
      "scripts/check-bundle-size.mjs if the growth is intended."
  );
  process.exit(1);
}
