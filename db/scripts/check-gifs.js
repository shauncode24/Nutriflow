// npm run gifs:check
// Writes data/gif-names.csv (the file name each exercise needs) and lists files that match no exercise.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { gifFile } from "../../frontend/src/utils/exerciseGif.js";

const path = (relative) => fileURLToPath(new URL(`../../${relative}`, import.meta.url));

const folder = path("frontend/public/exercises");
const files = new Set(existsSync(folder) ? readdirSync(folder).filter((file) => !file.startsWith(".")) : []);

// The same entries the import leaves out are left out here.
const names = new Map();
for (const { name, instructions } of JSON.parse(readFileSync(path("db/seeds/exercises.json"), "utf8"))) {
  if (instructions?.length && !names.has(gifFile(name))) names.set(gifFile(name), name);
}

const rows = [...names].map(([file, name]) => `"${name.replaceAll('"', '""')}",${file},${files.has(file) ? "yes" : "no"}`);
mkdirSync(path("data"), { recursive: true });
writeFileSync(path("data/gif-names.csv"), `name,file,have\n${rows.join("\n")}\n`);

const unmatched = [...files].filter((file) => !names.has(file));
console.log(`${files.size - unmatched.length} of ${names.size} exercises have a GIF. Full list: data/gif-names.csv`);
if (unmatched.length) console.log(`These files match no exercise:\n  ${unmatched.join("\n  ")}`);
