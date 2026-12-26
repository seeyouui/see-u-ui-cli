import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const formats = {
  "mp-weixin": ["wxml", "wxss"],
  "mp-alipay": ["axml", "acss"],
  "mp-baidu": ["swan", "css"],
  "mp-toutiao": ["ttml", "ttss"],
  "mp-lark": ["ttml", "ttss"],
  "mp-qq": ["qml", "qss"],
  "mp-kuaishou": ["ksml", "css"],
  "mp-jd": ["jxml", "jxss"],
  "mp-xhs": ["xhsml", "css"],
  "mp-harmony": ["hxml", "css"],
  "quickapp-webview": ["qxml", "css"],
  "quickapp-webview-huawei": ["qxml", "css"],
  "quickapp-webview-union": ["qxml", "css"],
};
const read = (path) => readFileSync(path, "utf8");
const targets = process.argv.slice(2);
if (!targets.length) targets.push("mp-weixin");

for (const platform of targets) {
  assert.ok(Object.hasOwn(formats, platform), "Unknown platform " + platform);
  const [markup, style] = formats[platform];
  const root = resolve("dist/build", platform);
  const app = JSON.parse(read(join(root, "app.json")));
  const pages = [...app.pages];
  for (const { root: dir, pages: items } of app.subPackages ?? []) {
    for (const page of items) pages.push(join(dir, page));
  }
  assert.ok(pages.length, "No pages in " + platform);

  function check(path) {
    for (const ext of ["json", "js", markup]) {
      const file = path + "." + ext;
      const stat = statSync(file, { throwIfNoEntry: false });
      assert.ok(stat?.isFile() && stat.size > 0, "Missing or empty " + file);
    }
  }

  for (const page of pages) check(join(root, page));
  let refs = 0;
  const missing = new Set();
  for (const file of readdirSync(root, { recursive: true })) {
    const path = join(root, file);
    if (file.endsWith("see-parse." + style)) {
      assert.ok(
        !read(path).includes("see-parse__rich--h5"),
        "H5 selectors leaked into " + file,
      );
    }
    if (!file.endsWith(".json")) continue;
    const { usingComponents = {} } = JSON.parse(read(path));
    const template = path.slice(0, -4) + markup;
    if (existsSync(template)) {
      // An import can shadow easycom: the tag survives, but usingComponents is empty.
      const tags = read(template)
        .replace(/<!--[\s\S]*?-->/g, "")
        .matchAll(/<(see-[\w-]+)\b/g);
      for (const [, tag] of tags) {
        if (!usingComponents[tag] && !app.usingComponents?.[tag]) {
          missing.add(file + " uses unregistered " + tag);
        }
      }
    }
    for (const target of Object.values(usingComponents)) {
      if (target.includes("://")) continue;
      check(
        target.startsWith("/")
          ? join(root, target)
          : resolve(dirname(path), target),
      );
      refs++;
    }
  }
  assert.equal(missing.size, 0, [...missing].join("\n"));
  console.log(
    platform,
    "verified",
    pages.length,
    "pages and",
    refs,
    "local component references.",
  );
}
