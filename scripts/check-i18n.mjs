import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const require = createRequire(import.meta.url);
const cli = require.resolve("@dcloudio/vite-plugin-uni/bin/uni.js");
const { version } = require("vue-i18n/package.json");

// The normal demo uses its own translations and does not import Vue I18n.
for (const [platform, bundle] of [["mp-weixin", "common/vendor.js"], ["app", "app-service.js"]]) {
  const output = resolve("dist/verify-i18n", platform);
  execFileSync(process.execPath, [cli, "build", "-p", platform], {
    env: { ...process.env, UNI_INPUT_DIR: resolve("scripts/fixtures/i18n"), UNI_OUTPUT_DIR: output },
    stdio: "inherit",
  });
  const code = readFileSync(resolve(output, bundle), "utf8");
  assert.ok(code.includes(version), platform + " did not bundle Vue I18n " + version);
  if (platform === "mp-weixin") {
    assert.doesNotMatch(code, /\bnew\s+Function\s*\(|\beval\s*\(/, "Mini programs require a runtime-only build");
  }
  console.log(platform + " bundled Vue I18n " + version);
}
