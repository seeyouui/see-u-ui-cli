import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const root = resolve("dist/build/mp-weixin");
const read = (path) => readFileSync(path, "utf8");
const pages = JSON.parse(read(join(root, "app.json"))).pages;
assert.ok(pages.length, "No pages in the mini program");

function check(path) {
  for (const ext of [".json", ".js", ".wxml"]) {
    assert.ok(existsSync(path + ext), "Missing " + path + ext);
  }
}

for (const path of pages) check(join(root, path));
let refs = 0;
for (const file of readdirSync(root, { recursive: true })) {
  const path = join(root, file);
  if (file.endsWith("see-parse.wxss")) {
    assert.ok(!read(path).includes("see-parse__rich--h5"), "H5 selectors leaked into " + file);
  }
  if (!file.endsWith(".json")) continue;
  const { usingComponents = {} } = JSON.parse(read(path));
  for (const target of Object.values(usingComponents)) {
    if (target.includes("://")) continue;
    check(target.startsWith("/") ? join(root, target) : resolve(dirname(path), target));
    refs++;
  }
}
console.log("Verified", pages.length, "pages and", refs, "local component references.");
