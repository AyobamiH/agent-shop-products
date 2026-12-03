import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve, dirname, sep } from "node:path";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const data = JSON.parse(readFileSync(resolve(ROOT, "catalog/sources.json"), "utf8"));
const reviewedExceptions = [
  "products/faceless-explainer/scripts/captions.mjs",
  "products/pr-to-video/scripts/captions.mjs",
  "products/pr-to-video/scripts/ingest.mjs",
  "products/product-launch-video/scripts/assemble-index.mjs",
  "products/product-launch-video/scripts/build-frame.mjs",
  "products/product-launch-video/scripts/captions.mjs",
  "products/website-to-video/scripts/w2h-verify.mjs",
];
test("only seven exact-source owner-profile imports exceed 400 physical lines", () => {
  const sourcePaths = new Set();
  for (const item of data.products) {
    if (item.origin?.sourceKind !== "owner-profile") continue;
    sourcePaths.add(item.canonical.path);
    for (const related of item.supportingFiles || []) sourcePaths.add(related.canonicalPath);
  }
  const large = [...sourcePaths].filter(path => {
    if (!path.startsWith("products/") ||
        !/\.(?:mjs|js|ts|tsx|py|sh)$/.test(path)) return false;
    const absolute = resolve(ROOT, path);
    assert.ok(absolute.startsWith(ROOT + sep), "non-contained import path");
    return readFileSync(absolute, "utf8").split(/\r?\n/).length > 400;
  }).sort();
  assert.deepEqual(large, reviewedExceptions);
});
