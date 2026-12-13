// npm run db:import-foods
// Loads INDB (from data/indb/) and the staples into the foods table. Safe to run again.
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import pg from "pg";
import readXlsxFile from "read-excel-file/node";
import { env } from "../../backend/src/config/env.js";
import { namesFrom, num, round, toFood } from "./lib/indb.js";
import { parseCsv } from "./lib/csv.js";

const path = (relative) => fileURLToPath(new URL(`../../${relative}`, import.meta.url));

async function sheet(name) {
  const file = path(`data/indb/${name}`);
  if (!existsSync(file)) {
    console.error(`Missing ${file}. Download it from https://github.com/lindsayjaacks/Indian-Nutrient-Databank-INDB-`);
    process.exit(1);
  }
  const [{ data }] = await readXlsxFile(file);
  const [header, ...rows] = data;
  return rows.map((row) => Object.fromEntries(header.map((column, i) => [column, row[i] ?? ""])));
}

const [dishes, ingredientRows, sizes] = await Promise.all([
  sheet("INDB.xlsx"),
  sheet("recipes.xlsx"),
  sheet("recipes_servingsize.xlsx"),
]);
const ingredients = Map.groupBy(ingredientRows, (r) => r.recipe_code);
const sizeByCode = new Map(sizes.map((r) => [r.recipe_code, r]));
const notFried = new Set(JSON.parse(readFileSync(path("db/seeds/fried.json"), "utf8")).notFried);

const results = dishes.map((row) =>
  toFood(row, { ingredients: ingredients.get(row.food_code), size: sizeByCode.get(row.food_code), notFried })
);
const foods = results.filter((r) => !r.skipped).map((r) => r.food);

for (const row of parseCsv(readFileSync(path("db/seeds/staples.csv"), "utf8"))) {
  const grams = num(row.serving_grams);
  const per = (value) => (grams === null ? null : round((num(value) * grams) / 100));
  foods.push({
    code: row.code,
    name: row.name,
    source: "USDA",
    aliases: [...new Set([...namesFrom(row.name), ...row.aliases.split(";")])],
    kcal_100g: num(row.kcal_100g),
    protein_100g: num(row.protein_100g),
    carbs_100g: num(row.carbs_100g),
    fat_100g: num(row.fat_100g),
    fibre_100g: num(row.fibre_100g) ?? 0,
    micros_100g: Object.fromEntries(
      ["calcium_mg", "iron_mg", "sodium_mg"].filter((k) => num(row[k]) !== null).map((k) => [k, num(row[k])])
    ),
    serving_unit: row.serving_unit || null,
    serving_grams: grams,
    serving_kcal: per(row.kcal_100g),
    serving_protein: per(row.protein_100g),
    serving_carbs: per(row.carbs_100g),
    serving_fat: per(row.fat_100g),
    serving_fibre: per(row.fibre_100g),
    is_estimated: row.is_estimated === "true",
    estimate_note: row.note || null,
    default_to_serving: false,
  });
}

// Hand-picked aliases decide which food comes first for common words.
const byName = new Map(foods.map((f) => [f.name, f]));
const byCode = new Map(foods.map((f) => [f.code, f]));
for (const food of foods) food.top_aliases = [];
for (const food of foods.filter((f) => f.source === "USDA")) {
  food.top_aliases.push(...food.aliases);
}
for (const row of parseCsv(readFileSync(path("db/seeds/aliases.csv"), "utf8"))) {
  const food = byCode.get(row.food_code_or_name) ?? byName.get(row.food_code_or_name);
  if (!food) throw new Error(`aliases.csv: no food called "${row.food_code_or_name}"`);
  food.top_aliases.push(row.alias.toLowerCase());
}
for (const food of foods) {
  food.search_text = [...new Set([food.name.toLowerCase(), ...food.aliases, ...food.top_aliases])].join(" | ");
}

for (const food of foods) {
  food.iron_100g = food.micros_100g.iron_mg ?? null;
  food.serving_iron =
    food.iron_100g === null || food.serving_kcal === null ? null : (food.iron_100g * food.serving_grams) / 100;
}

const COLUMNS = Object.keys(foods[0]);
const UPDATED = COLUMNS.filter((c) => c !== "code");
const client = new pg.Client({ connectionString: env.directDatabaseUrl });
await client.connect();
const { rows } = await client.query(
  `INSERT INTO foods (${COLUMNS.join(", ")})
   SELECT ${COLUMNS.join(", ")} FROM jsonb_populate_recordset(NULL::foods, $1::jsonb)
   ON CONFLICT (code) DO UPDATE SET ${UPDATED.map((c) => `${c} = EXCLUDED.${c}`).join(", ")}
   WHERE (${UPDATED.map((c) => `foods.${c}`).join(", ")}) IS DISTINCT FROM (${UPDATED.map((c) => `EXCLUDED.${c}`).join(", ")})
   RETURNING (xmax = 0) AS inserted`,
  [JSON.stringify(foods)]
);
await client.end();

const inserted = rows.filter((r) => r.inserted).length;
console.log(`${foods.length} foods: ${inserted} added, ${rows.length - inserted} updated, ${foods.length - rows.length} unchanged.`);

const skipped = results.filter((r) => r.skipped);
if (skipped.length) {
  console.log(`Left out ${skipped.length}:`);
  for (const r of skipped) console.log(`  ${r.food.code} ${r.food.name} (${r.skipped})`);
}
const corrected = foods.filter((f) => f.source === "INDB" && f.is_estimated);
console.log(`${corrected.length} deep-fried dishes corrected.`);
const mismatched = foods.filter((f) => {
  const fromMacros = 4 * f.protein_100g + 4 * f.carbs_100g + 9 * f.fat_100g;
  return f.kcal_100g > 30 && Math.abs(fromMacros - f.kcal_100g) / f.kcal_100g > 0.2;
});
console.log(`${mismatched.length} foods where calories and macros disagree by more than 20% (review): ${mismatched.map((f) => f.code).join(" ")}`);
const large = foods.filter((f) => f.serving_kcal > 800);
console.log(`${large.length} servings above 800 kcal: ${large.map((f) => `${f.code} ${f.serving_unit} ${Math.round(f.serving_kcal)}`).join("; ")}`);
