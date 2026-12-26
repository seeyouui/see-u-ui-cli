import { execFileSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const dir = "src";
const expected = git("rev-parse", ":" + dir);
const revision = () => git("-C", dir, "rev-parse", "HEAD");
const dirty = (...paths) => git("-C", dir, "status", "--porcelain", "--ignored", "--untracked-files=normal", "--", ...paths);

if (existsSync(dir + "/.git")) {
  // Git checkout can overwrite ignored files during a revision change.
  if (revision() !== expected && dirty()) {
    throw new Error("Back up local changes and ignored files in " + dir + "/ before updating the pinned source.");
  }
} else if (existsSync(dir) && readdirSync(dir).length) {
  throw new Error("Move the existing " + dir + "/ outside the checkout, then run pnpm run prepare.");
}

git("submodule", "update", "--init", "--checkout", "--depth", "1", "--", dir);
if (revision() !== expected) throw new Error("Unexpected SeeYouUI source revision.");
