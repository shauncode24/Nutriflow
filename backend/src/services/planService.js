import pool from "../config/db.js";
import { HttpError } from "../config/httpError.js";
import { toPublicFood } from "./foodService.js";

const NUTRIENTS = ["calories", "proteins", "carbs", "fats"];
const round = (value) => Math.round(value * 100) / 100;

// Nutrients for a quantity of a food, in grams or in the food's own serving.
export function nutrientsFor(food, quantity, unit) {
  const { per100g, serving, servingUnit, name } = toPublicFood(food);
  const basis = unit === "g" ? per100g : unit === servingUnit ? serving : null;
  if (!basis) throw new HttpError(400, `${name} can't be measured in ${unit}.`);
  const factor = unit === "g" ? quantity / 100 : quantity;
  return Object.fromEntries(NUTRIENTS.map((key) => [key, round((basis[key] ?? 0) * factor)]));
}

// Works out the row to store for one item. `old` is the saved row it replaces, if any.
async function toRow(client, item, old) {
  const foodId = item.foodId ?? old?.food_id ?? null;
  const base = { meal_type: item.mealType, quantity: item.quantity, quantity_unit: item.unit };

  // Unchanged items keep the figures they were saved with, even if the food is corrected later.
  if (old && foodId === old.food_id && item.unit === old.quantity_unit && item.quantity === old.quantity) {
    return { ...old, ...base };
  }
  if (foodId !== null) {
    const { rows } = await client.query("SELECT * FROM foods WHERE id = $1", [foodId]);
    if (!rows[0]) throw new HttpError(400, "One of these foods no longer exists. Remove it and add it again.");
    return { ...base, food_id: foodId, food: rows[0].name, ...nutrientsFor(rows[0], item.quantity, item.unit) };
  }
  // Items saved before the food database have no food to recalculate from, so they are scaled.
  if (old && item.unit === old.quantity_unit) {
    const factor = item.quantity / old.quantity;
    return { ...old, ...base, ...Object.fromEntries(NUTRIENTS.map((key) => [key, round(old[key] * factor)])) };
  }
  throw new HttpError(400, "Choose each food from the list.");
}

const COLUMNS = ["meal_type", "food", "food_id", "quantity", "quantity_unit", ...NUTRIENTS];

export async function saveItems(client, planId, items) {
  const saved = await client.query("SELECT * FROM meal_items WHERE plan_id = $1", [planId]);
  const existing = new Map(saved.rows.map((row) => [row.id, row]));
  const kept = [];

  for (const item of items) {
    let old = null;
    if (item.id != null) {
      old = existing.get(item.id);
      // Unknown, someone else's, or listed twice.
      if (!old || kept.includes(item.id)) throw new HttpError(404, "Food not found");
    }
    const row = await toRow(client, item, old);
    const values = COLUMNS.map((column) => row[column]);

    if (old) {
      await client.query(
        `UPDATE meal_items SET ${COLUMNS.map((c, i) => `${c} = $${i + 2}`).join(", ")} WHERE id = $1`,
        [old.id, ...values]
      );
      kept.push(old.id);
    } else {
      const inserted = await client.query(
        `INSERT INTO meal_items (plan_id, ${COLUMNS.join(", ")})
         VALUES ($1, ${COLUMNS.map((c, i) => `$${i + 2}`).join(", ")}) RETURNING id`,
        [planId, ...values]
      );
      kept.push(inserted.rows[0].id);
    }
  }
  await client.query("DELETE FROM meal_items WHERE plan_id = $1 AND id <> ALL($2::int[])", [planId, kept]);
}

const TOTALS = `SELECT id, plan_name AS name, created_at AS "createdAt", calories, proteins, carbs, fats
  FROM meal_plan_totals`;

export const listPlans = async (userId) =>
  (await pool.query(`${TOTALS} WHERE user_id = $1 ORDER BY id`, [userId])).rows;

// The plan with its items, or null if it is not this user's.
export async function loadPlan(planId, userId) {
  const plan = (await pool.query(`${TOTALS} WHERE id = $1 AND user_id = $2`, [planId, userId])).rows[0];
  if (!plan) return null;

  const items = (await pool.query("SELECT * FROM meal_items WHERE plan_id = $1 ORDER BY id", [planId])).rows;
  const ids = items.map((item) => item.food_id).filter((id) => id !== null);
  const foods = (await pool.query("SELECT * FROM foods WHERE id = ANY($1::int[])", [ids])).rows;
  const byId = new Map(foods.map((food) => [food.id, toPublicFood(food)]));

  return {
    ...plan,
    items: items.map((item) => ({
      id: item.id,
      foodId: item.food_id,
      mealType: item.meal_type,
      name: item.food,
      quantity: item.quantity,
      unit: item.quantity_unit,
      calories: item.calories,
      proteins: item.proteins,
      carbs: item.carbs,
      fats: item.fats,
      food: byId.get(item.food_id) ?? null,
    })),
  };
}
