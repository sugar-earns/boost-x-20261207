// Boost X, Dec 7 2026: hand the four post addresses in POSTS.json to the house.
//
// The program does one small job. It reads the list from this repository,
// checks every entry looks like an X status address, and copies the list
// unchanged into the output directory. It never touches the network, never
// reads the clock, and never writes anywhere outside the repository and
// the output directory, so two runs always write the same bytes.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

// The repository root is the directory this file lives in.
const root = dirname(fileURLToPath(import.meta.url));

// The house sets MAKEFUN_OUTPUT_DIR; without it the output goes to /output.
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Read the list exactly as it stands, so the copy stays byte for byte.
const raw = readFileSync(join(root, "POSTS.json"), "utf8");
const list = JSON.parse(raw);

if (!list || typeof list !== "object" || !Array.isArray(list.posts)) {
  throw new Error("POSTS.json must hold an object with a posts array");
}
if (list.posts.length < 1 || list.posts.length > 4) {
  throw new Error("POSTS.json must name between 1 and 4 posts");
}

const allowedHosts = new Set([
  "x.com",
  "www.x.com",
  "twitter.com",
  "www.twitter.com",
  "mobile.twitter.com",
]);

const seen = new Set();
for (const entry of list.posts) {
  if (typeof entry !== "string") {
    throw new Error("every post address must be a string");
  }
  const url = new URL(entry);
  if (url.protocol !== "https:") {
    throw new Error(`not an https address: ${entry}`);
  }
  if (url.search !== "" || url.hash !== "") {
    throw new Error(`address must carry no query or fragment: ${entry}`);
  }
  if (!allowedHosts.has(url.hostname)) {
    throw new Error(`not an X address: ${entry}`);
  }
  const parts = url.pathname.split("/").filter(Boolean);
  if (parts.length !== 3 || parts[1] !== "status" || !/^\d+$/.test(parts[2])) {
    throw new Error(`not a status address: ${entry}`);
  }
  if (seen.has(entry)) {
    throw new Error(`duplicate post address: ${entry}`);
  }
  seen.add(entry);
}

mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, "POSTS.json");
writeFileSync(outPath, raw);

// Read the copy back and check it landed byte for byte, so a short or
// interrupted write fails loudly instead of handing in a broken list.
if (readFileSync(outPath, "utf8") !== raw) {
  throw new Error("POSTS.json copy does not match the original");
}
