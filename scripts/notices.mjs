import { readFileSync, existsSync, writeFileSync } from "node:fs";
const read = (path) => readFileSync(path, "utf8");
const { packages } = JSON.parse(read("package-lock.json"));
let result =
  "Cherry Days Community | Third-party notices\nThese texts cover third-party components only. The project license is pending.\n";
for (const [dir, pack] of Object.entries(packages)) {
  if (!dir || pack.dev) continue;
  const file = ["LICENSE", "LICENSE.md", "LICENSE.txt"]
    .map((s) => dir + "/" + s)
    .find(existsSync);
  if (!file) throw Error("Review license for " + dir);
  const meta = JSON.parse(read(dir + "/package.json"));
  if (meta.version !== pack.version || meta.license !== pack.license)
    throw Error("Check dependency " + dir);
  result +=
    "\n" +
    "-".repeat(72) +
    "\n" +
    meta.name +
    " " +
    meta.version +
    "\n" +
    pack.resolved +
    "\n\n" +
    read(file).trim() +
    "\n";
}
const path = "public/NOTICES.txt";
if (process.argv.includes("--write")) writeFileSync(path, result);
if (read(path) !== result)
  throw Error("Review dependencies and regenerate third-party notices.");
console.log("Third-party notices match installed packages and lockfile.");
