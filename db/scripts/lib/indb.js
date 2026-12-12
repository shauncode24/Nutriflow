// Pure functions for turning INDB rows into rows of the foods table. See PLAN.md 1.4.

export const OIL_DENSITY = 0.92;
export const OIL_UPTAKE = 0.15;
const FAT_WORDS = /\b(fat|oil|ghee|dalda|vanaspati)\b/i;
// Ingredients that mention fat but are not a frying medium.
const NOT_A_FAT = /\b(milk|cream|stock)\b/i;
const DRY_STAPLES = /\b(rice|flour|atta|maida|besan|dal|semolina|suji|rava|oats|vermicelli|noodles?|pasta|macaroni|spaghetti|sago)\b/i;
const LIQUIDS = /\b(water|milk|curd|stock|buttermilk|juice)\b/i;

export const num = (value) => {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

export const round = (value) => (value === null ? null : Math.round(value * 100) / 100);

// "Potato parantha/paratha (Aloo ka parantha/paratha)" gives every spelling of both names.
export function namesFrom(name) {
  const brackets = [...name.matchAll(/\(([^()]*)\)/g)].map((m) => m[1]);
  const base = name.replace(/\([^()]*\)/g, " ");
  const names = new Set();
  for (const phrase of [base, ...brackets]) {
    const words = phrase.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;
    let variants = [[]];
    for (const word of words) {
      const options = word.split("/").filter(Boolean);
      variants = variants.flatMap((v) => options.map((o) => [...v, o])).slice(0, 16);
    }
    for (const v of variants) names.add(v.join(" "));
  }
  return [...names];
}

const millilitresOrGrams = (amount, unit) => {
  const u = String(unit).toLowerCase();
  if (u === "ml") return { grams: amount * OIL_DENSITY, amount };
  if (u === "g" || u === "gm") return { grams: amount, amount };
  if (u === "c" || u.startsWith("cup")) return { grams: amount * 240 * OIL_DENSITY, amount: amount * 240 };
  return null;
};

// Grams of frying fat listed in a recipe: any single fat entry of 100 ml or g and above.
export function fryingOilGrams(ingredients) {
  let total = 0;
  for (const item of ingredients) {
    const amount = num(item.amount);
    const name = item.ingredient_name_org ?? "";
    if (!FAT_WORDS.test(name) || NOT_A_FAT.test(name) || amount === null) continue;
    const converted = millilitresOrGrams(amount, item.unit);
    if (converted && converted.amount >= 100) total += converted.grams;
  }
  return total;
}

export function lacksCookingWater(ingredients) {
  const names = ingredients.map((i) => i.ingredient_name_org ?? "");
  return names.some((n) => DRY_STAPLES.test(n)) && !names.some((n) => LIQUIDS.test(n));
}

// Removes the frying oil that stays in the pan. Returns null if the figures do not add up.
export function correctFried({ servingGrams, servingKcal, servingFat, pieces, oilGrams }) {
  const baseGrams = servingGrams * pieces - oilGrams;
  if (!(baseGrams > 0)) return null;
  const removedGrams = oilGrams - OIL_UPTAKE * baseGrams;
  if (removedGrams <= 0) return null;
  const perPiece = removedGrams / pieces;
  const kcal = servingKcal - perPiece * 9;
  if (!(kcal > 0)) return null;
  return {
    servingGrams: servingGrams - perPiece,
    servingKcal: kcal,
    servingFat: Math.max(servingFat - perPiece, 0),
  };
}

const MAIN = { kcal: "energy_kcal", protein: "protein_g", carbs: "carb_g", fat: "fat_g", fibre: "fibre_g" };
const NOT_MICROS = new Set(["food_code", "food_name", "primarysource", "servings_unit", "energy_kj", ...Object.values(MAIN)]);
const FATTY_ACIDS = new Set(["sfa_mg", "mufa_mg", "pufa_mg"]);

export function toFood(row, { ingredients = [], size, notFried = new Set() }) {
  const names = namesFrom(row.food_name);
  const per100 = Object.fromEntries(Object.entries(MAIN).map(([k, c]) => [k, num(row[c]) ?? 0]));
  const serving = Object.fromEntries(Object.entries(MAIN).map(([k, c]) => [k, num(row[`unit_serving_${c}`])]));
  let grams = serving.kcal !== null && per100.kcal > 0 ? (serving.kcal / per100.kcal) * 100 : null;
  let micros = Object.fromEntries(
    Object.keys(row)
      .filter((k) => !NOT_MICROS.has(k) && !k.startsWith("unit_serving_") && num(row[k]) !== null)
      .map((k) => [k, num(row[k])])
  );

  let isEstimated = false;
  let note = null;
  let skipped = null;
  const oilGrams = notFried.has(row.food_code) ? 0 : fryingOilGrams(ingredients);

  if (oilGrams > 0) {
    const pieces = num(size?.no_of_servings) * num(size?.size_of_servings);
    const fixed =
      grams !== null && pieces > 0
        ? correctFried({ servingGrams: grams, servingKcal: serving.kcal, servingFat: serving.fat, pieces, oilGrams })
        : null;
    if (fixed) {
      // Same nutrients, less oil: rescale everything that is measured per 100g.
      const scale = grams / fixed.servingGrams;
      const fatShare = serving.fat > 0 ? fixed.servingFat / serving.fat : 0;
      micros = Object.fromEntries(
        Object.entries(micros).map(([k, v]) => [k, v * scale * (FATTY_ACIDS.has(k) ? fatShare : 1)])
      );
      grams = fixed.servingGrams;
      serving.kcal = fixed.servingKcal;
      serving.fat = fixed.servingFat;
      for (const k of Object.keys(MAIN)) per100[k] = ((serving[k] ?? 0) / grams) * 100;
      isEstimated = true;
      note = `Deep-fried: assumes the food keeps ${OIL_UPTAKE * 100}% of its weight in frying oil.`;
    } else {
      skipped = "deep-fried recipe without usable serving figures";
    }
  }

  const noWater = oilGrams === 0 && lacksCookingWater(ingredients);
  const hasServing = grams !== null && Boolean(row.servings_unit);

  return {
    skipped,
    food: {
      code: row.food_code,
      name: row.food_name.trim(),
      source: "INDB",
      aliases: names,
      kcal_100g: round(per100.kcal),
      protein_100g: round(per100.protein),
      carbs_100g: round(per100.carbs),
      fat_100g: round(per100.fat),
      fibre_100g: round(per100.fibre),
      micros_100g: Object.fromEntries(Object.entries(micros).map(([k, v]) => [k, round(v)])),
      serving_unit: hasServing ? row.servings_unit : null,
      serving_grams: hasServing ? round(grams) : null,
      serving_kcal: hasServing ? round(serving.kcal) : null,
      serving_protein: hasServing ? round(serving.protein) : null,
      serving_carbs: hasServing ? round(serving.carbs) : null,
      serving_fat: hasServing ? round(serving.fat) : null,
      serving_fibre: hasServing ? round(serving.fibre) : null,
      is_estimated: isEstimated,
      estimate_note: note,
      default_to_serving: hasServing && (isEstimated || noWater),
    },
  };
}
