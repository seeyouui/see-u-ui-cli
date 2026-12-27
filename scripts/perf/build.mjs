import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

// Build an isolated production app so both revisions share uni-app, Vue and the browser.
const scenarios = {
  table: ["index", "Select all", "table"],
  sku: ["sku", "SKU", "sku", "popup", "number-box"],
  area: ["area", "Area", "area", "popup"],
  scale: ["scale", "Large datasets", "tree", "table", "form", "form-item", "index-list", "select", "filter", "popup", "cascader"],
};
const scenario = process.argv[2] ?? "table";
if (!Object.hasOwn(scenarios, scenario)) throw Error("Expected " + Object.keys(scenarios).join(", "));
const base =
  scenario === "scale" ? "6d0c4aba48cef4e85aa18a5135fe68ae387fbe41" : "e15cf60c4899a926af28e4902c05ea9321b9f5c6";
const [page, title, ...components] = scenarios[scenario];
const current = execFileSync("git", ["rev-parse", ":src"], {
  encoding: "utf8",
}).trim();
if (scenario === "scale" && base === current) {
  throw Error("Identical baseline and candidate. Update the CLI checkout and run pnpm run prepare.");
}
const work = mkdtempSync(resolve(".perf-h5-"));
const app = join(work, "src");
const parts = [...components.map((name) => "components/see-" + name), "locale", "utils", "theme.scss", "index.scss"];

for (const [label, revision] of [
  ["old", base],
  ["new", current],
]) {
  const dest = join(app, label);
  mkdirSync(dest, { recursive: true });
  const archive = execFileSync("git", ["-C", "src", "archive", revision + ":uni_modules/see-u-ui", "--", ...parts], {
    maxBuffer: 8 * 1024 * 1024,
  });
  execFileSync("tar", ["-xf", "-", "-C", dest], { input: archive });
}

for (const name of ["index.html", "vite.config.ts", "package.json"]) copyFileSync(name, join(work, name));
mkdirSync(join(app, "pages/index"), { recursive: true });
if (scenario === "scale") {
  writeFileSync(join(app, "revisions.json"), JSON.stringify({ baseline: base, candidate: current }));
}
copyFileSync(`scripts/perf/${page}.vue`, join(app, "pages/index/index.vue"));
writeFileSync(
  join(app, "pages.json"),
  JSON.stringify({
    pages: [
      {
        path: "pages/index/index",
        style: {
          navigationBarTitleText: "SeeYouUI · " + title,
        },
      },
    ],
  }),
);
writeFileSync(
  join(app, "manifest.json"),
  JSON.stringify({
    name: "SeeYouUI",
    appid: "__UNI__BENCH",
    versionName: "1.0.0",
    versionCode: "100",
    vueVersion: "3",
  }),
);
writeFileSync(
  join(app, "main.js"),
  "import { createSSRApp } from 'vue'\nimport App from './App.vue'\nexport function createApp() {return {app:createSSRApp(App)}}\n",
);
writeFileSync(
  join(app, "App.vue"),
  '<script>export default {}</script>\n<style lang="scss">@import "./new/theme.scss"; page {background:#f3f6f9;color:#192541}</style>',
);

const uni = resolve("node_modules/@dcloudio/vite-plugin-uni/bin/uni.js");
execFileSync(process.execPath, [uni, "build", "-p", "h5"], {
  cwd: work,
  stdio: "inherit",
});
console.log("Compared revisions", base, current);
console.log('python -m http.server 4173 --bind 127.0.0.1 --directory "' + join(work, "dist/build/h5") + '"');
