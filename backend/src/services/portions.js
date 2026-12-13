import pool from "../config/db.js";

// The serving units that "my katori" and "my roti" stand for.
const UNITS = { bowl: ["bowl", "katori"], roti: ["roti", "chapati"] };
const SERVING = ["serving_kcal", "serving_protein", "serving_carbs", "serving_fat", "serving_fibre", "serving_iron"];

export async function getPortions(userId, db = pool) {
  const { rows } = await db.query("SELECT bowl_grams, roti_grams FROM user_portions WHERE user_id = $1", [userId]);
  return {
    bowlGrams: rows[0]?.bowl_grams ?? null,
    rotiGrams: rows[0]?.roti_grams ?? null,
  };
}

export async function savePortions(userId, { bowlGrams, rotiGrams }) {
  await pool.query(
    `INSERT INTO user_portions (user_id, bowl_grams, roti_grams) VALUES ($1, $2, $3)
     ON CONFLICT (user_id) DO UPDATE SET bowl_grams = EXCLUDED.bowl_grams, roti_grams = EXCLUDED.roti_grams`,
    [userId, bowlGrams, rotiGrams],
  );
  return getPortions(userId);
}

// A food row with its serving resized to the person's own bowl or roti.
export function withPortion(row, portions) {
  // Their own foods already describe their own kitchen.
  if (!row || row.owner_id || !row.serving_grams) return row;
  const unit = row.serving_unit?.toLowerCase();
  const grams = UNITS.bowl.includes(unit) ? portions.bowlGrams : UNITS.roti.includes(unit) ? portions.rotiGrams : null;
  if (!grams) return row;
  const factor = grams / row.serving_grams;
  return {
    ...row,
    serving_grams: grams,
    ...Object.fromEntries(SERVING.map((key) => [key, row[key] === null ? null : row[key] * factor])),
  };
}
