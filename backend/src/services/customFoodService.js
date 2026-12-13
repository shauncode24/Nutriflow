import { randomUUID } from "node:crypto";
import pool from "../config/db.js";
import { normalise } from "./foodService.js";

export const MAX_CUSTOM_FOODS = 500;

// Field in the request -> column per serving, column per 100 g.
const FIELDS = {
  calories: ["serving_kcal", "kcal_100g"],
  proteins: ["serving_protein", "protein_100g"],
  carbs: ["serving_carbs", "carbs_100g"],
  fats: ["serving_fat", "fat_100g"],
  fibre: ["serving_fibre", "fibre_100g"],
  iron: ["serving_iron", "iron_100g"],
};

// The column values for what was typed. The other basis is worked out where the weight is known.
function toColumns(food) {
  const name = normalise(food.name);
  const grams = food.servingGrams ?? null;
  const entered = food.basis === "serving";
  // Turns an entered figure into the other basis, or nothing if that cannot be known.
  const factor = entered ? grams && 100 / grams : food.servingUnit && grams / 100;
  const columns = {
    name: food.name,
    aliases: [name],
    search_text: name,
    entered_basis: food.basis,
    serving_unit: food.servingUnit ?? null,
    serving_grams: grams,
  };
  for (const [field, [perServing, per100]] of Object.entries(FIELDS)) {
    const value = food[field] ?? (field === "fibre" ? 0 : null);
    const other = value === null || !factor ? null : value * factor;
    columns[perServing] = entered ? value : other;
    columns[per100] = entered ? other : value;
  }
  // This column may not be empty.
  columns.fibre_100g ??= 0;
  return columns;
}

const toCustomFood = (row) => ({
  id: row.id,
  name: row.name,
  basis: row.entered_basis,
  servingUnit: row.serving_unit,
  servingGrams: row.serving_grams,
  ...Object.fromEntries(
    Object.entries(FIELDS).map(([field, [perServing, per100]]) => [
      field,
      row[row.entered_basis === "serving" ? perServing : per100],
    ]),
  ),
});

export async function listCustomFoods(userId) {
  const { rows } = await pool.query("SELECT * FROM foods WHERE owner_id = $1 ORDER BY lower(name), id", [userId]);
  return rows.map(toCustomFood);
}

// Returns null once the person has as many as they are allowed.
export async function createCustomFood(userId, food) {
  const count = await pool.query("SELECT count(*)::int AS n FROM foods WHERE owner_id = $1", [userId]);
  if (count.rows[0].n >= MAX_CUSTOM_FOODS) return null;

  const values = {
    ...toColumns(food),
    code: `CUSTOM-${randomUUID()}`,
    source: "CUSTOM",
    status: "custom",
    owner_id: userId,
    created_by: userId,
  };
  const columns = Object.keys(values);
  const { rows } = await pool.query(
    `INSERT INTO foods (${columns.join(", ")}) VALUES (${columns.map((c, i) => `$${i + 1}`).join(", ")}) RETURNING *`,
    Object.values(values),
  );
  return toCustomFood(rows[0]);
}

// Returns null if the food is not this user's.
export async function updateCustomFood(userId, foodId, food) {
  const values = toColumns(food);
  const columns = Object.keys(values);
  const { rows } = await pool.query(
    `UPDATE foods SET ${columns.map((c, i) => `${c} = $${i + 3}`).join(", ")}
     WHERE id = $1 AND owner_id = $2 RETURNING *`,
    [foodId, userId, ...Object.values(values)],
  );
  return rows[0] ? toCustomFood(rows[0]) : null;
}

export async function deleteCustomFood(userId, foodId) {
  const deleted = await pool.query("DELETE FROM foods WHERE id = $1 AND owner_id = $2", [foodId, userId]);
  return deleted.rowCount > 0;
}
