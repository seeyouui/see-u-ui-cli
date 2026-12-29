import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";

process.env.NODE_ENV = "production";
process.env.UNI_PLATFORM = "h5";
process.env.UNI_CLI_CONTEXT = process.cwd();
process.env.UNI_INPUT_DIR = resolve("src");

const require = createRequire(import.meta.url);
const { parseJson, parseRpx2UnitOnce, resolveBuiltIn } = require("@dcloudio/uni-cli-shared");
const { rewriteSsrVue } = require(resolveBuiltIn("@dcloudio/uni-h5-vite/dist/utils/ssr"));
rewriteSsrVue();

// The renderer must see the same component instances as the uni-app runtime.
const fromRenderer = createRequire(require.resolve("@vue/server-renderer"));
assert.equal(fromRenderer.resolve("@vue/runtime-dom"), require.resolve("vue"), "Split SSR runtime");
assert.equal(require.resolve("@vue/runtime-core"), require.resolve("vue"), "Split component scope");

const { pages } = parseJson(readFileSync("src/pages.json", "utf8"), true);
assert.ok(pages.length, "No H5 pages to render");
const root = resolve("dist/build/h5/server");
const { render } = require(resolve(root, "entry-server.js"));
const manifest = require(resolve(root, "ssr-manifest.json"));
const { unit, unitRatio, unitPrecision } = parseRpx2UnitOnce(process.env.UNI_INPUT_DIR, "h5");
const convert = require("@dcloudio/uni-shared").createRpx2Unit(unit, unitRatio, unitPrecision);
const { ssrRenderStyle } = require("@vue/server-renderer");
const expected = convert("padding:10rpx;");
assert.equal(ssrRenderStyle({ padding: "10rpx" }), expected);
assert.equal(ssrRenderStyle("padding:10rpx;"), expected);
const error = console.error;
let failed = false;
console.error = (...args) => {
  failed = true;
  error(...args);
};
try {
  for (const { path } of pages) {
    const page = await render("/" + path, manifest);
    await new Promise((done) => setImmediate(done));
    assert.ok(page.title && page.appHtml && page.appContext && page.preloadLinks, "Incomplete SSR for " + path);
    assert.ok(!failed, "SSR logged an error for " + path);
  }
} finally {
  console.error = error;
}
console.log("SSR verified " + pages.length + " pages.");
