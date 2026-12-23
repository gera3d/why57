#!/usr/bin/env node
// Builds the staging copy of why57.com into _staging/.
// The pages are the ones in this branch. What changes is only what must not
// reach the outside world: see docs/STAGING.md.

import { execFileSync } from "node:child_process";
import { copyFileSync, cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const OUT = path.join(ROOT, "_staging");

// Not part of the website, or tied to the live site's accounts.
const SKIP_FOLDERS = new Set([
  "cloudflare", "docs", "experiments", "growth", "output", "proposals", "qa", "scripts", "tests"
]);
const SKIP_FILES = new Set([
  "CNAME", "dashboard.html", "package.json", "robots.txt", "site-config.example.js", "sitemap.xml"
]);

function belongsOnStaging(file) {
  if (file.startsWith(".")) return false;
  if (SKIP_FILES.has(file) || SKIP_FOLDERS.has(file.split("/")[0])) return false;
  return file.includes("/") || !file.endsWith(".md");
}

const files = execFileSync("git", ["ls-files", "-z"], { cwd: ROOT, encoding: "utf8" })
  .split("\0")
  .filter((file) => file && belongsOnStaging(file));

const branch = process.env.CF_PAGES_BRANCH ||
  execFileSync("git", ["rev-parse", "--abbrev-ref", "HEAD"], { cwd: ROOT, encoding: "utf8" }).trim();
const label = branch.replace(/[^\w./-]/g, "");
const guardTag = `<meta name="robots" content="noindex, nofollow"><script src="/_staging-guard.js" data-branch="${label}"></script>`;

rmSync(OUT, { recursive: true, force: true });
let pages = 0;

for (const file of files) {
  const from = path.join(ROOT, file);
  const to = path.join(OUT, file);
  mkdirSync(path.dirname(to), { recursive: true });

  if (!file.endsWith(".html")) {
    cpSync(from, to);
    continue;
  }

  // The guard has to be the first script on the page, ahead of analytics.js.
  const html = readFileSync(from, "utf8")
    .replace(/<meta\s+name=["'](?:robots|googlebot|google-site-verification)["'][^>]*>/gi, "");
  const guarded = html.replace(/<head(?:\s[^>]*)?>/i, (head) => head + guardTag);
  if (guarded === html) throw new Error(`${file} has no <head>, so staging cannot protect it.`);
  writeFileSync(to, guarded);
  pages += 1;
}

copyFileSync(path.join(HERE, "guard.js"), path.join(OUT, "_staging-guard.js"));
copyFileSync(path.join(HERE, "worker.js"), path.join(OUT, "_worker.js"));
// Crawlers may fetch pages so that they can see the noindex on each one.
writeFileSync(path.join(OUT, "robots.txt"), "User-agent: *\nAllow: /\n");

console.log(`Staging build of "${branch}": ${pages} pages, ${files.length} files in _staging/`);
