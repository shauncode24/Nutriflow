import pool from "../config/db.js";
import { transaction } from "../config/transaction.js";
import { HttpError } from "../config/httpError.js";
import { getFoods, toPublicFood } from "./foodService.js";
import { NUTRIENTS, amountsFor, round } from "./nutrients.js";
import { getProfile } from "./profileService.js";
import { getSavedMeal } from "./savedMealService.js";

const COLUMNS = `id, meal_type AS "mealType", food_id AS "foodId", food AS name, quantity, quantity_unit AS unit,
  ${NUTRIENTS.join(", ")}`;
const foodMissing = () => new HttpError(404, "Food not found");

export async function getDay(userId, date) {
  const { rows } = await pool.query(
    `SELECT ${COLUMNS} FROM diary_entries WHERE user_id = $1 AND entry_date = $2 ORDER BY id`,
    [userId, date],
  );
  const foods = await getFoods(
    userId,
    rows.map((row) => row.foodId),
  );
  const sum = (key) => round(rows.reduce((total, row) => total + (row[key] ?? 0), 0));
  return {
    date,
    entries: rows.map((row) => ({
      ...row,
      food: foods.has(row.foodId) ? toPublicFood(foods.get(row.foodId)) : null,
    })),
    totals: Object.fromEntries(NUTRIENTS.map((key) => [key, sum(key)])),
    // How many entries the iron total leaves out.
    ironUnknown: rows.filter((row) => row.iron === null).length,
    targets: (await getProfile(userId)).targets,
  };
}

const insert = (client, userId, date, entry) =>
  client.query(
    `INSERT INTO diary_entries (user_id, entry_date, meal_type, food_id, food, quantity, quantity_unit, ${NUTRIENTS.join(", ")})
     VALUES ($1, $2, $3, $4, $5, $6, $7, ${NUTRIENTS.map((key, i) => `$${i + 8}`).join(", ")})`,
    [
      userId,
      date,
      entry.mealType,
      entry.foodId,
      entry.name,
      entry.quantity,
      entry.unit,
      ...NUTRIENTS.map((key) => entry[key]),
    ],
  );

export async function addFoods(userId, date, items) {
  await transaction(async (client) => {
    const foods = await getFoods(
      userId,
      items.map((item) => item.foodId),
      client,
    );
    for (const item of items) {
      const food = foods.get(item.foodId);
      if (!food) throw foodMissing();
      await insert(client, userId, date, {
        ...item,
        name: food.name,
        ...amountsFor(food, item.quantity, item.unit),
      });
    }
  });
  return getDay(userId, date);
}

// Returns false if the entry is not this user's.
export async function updateEntry(userId, entryId, change) {
  return transaction(async (client) => {
    const { rows } = await client.query("SELECT * FROM diary_entries WHERE id = $1 AND user_id = $2 FOR UPDATE", [
      entryId,
      userId,
    ]);
    const old = rows[0];
    if (!old) return false;

    const foodId = change.foodId ?? old.food_id;
    let name = old.food;
    let amounts;
    if (foodId === old.food_id && change.unit === old.quantity_unit) {
      // The same food in the same unit: the saved figures are scaled, even if the food has changed since.
      const factor = change.quantity / old.quantity;
      amounts = Object.fromEntries(
        NUTRIENTS.map((key) => [key, old[key] === null ? null : round(old[key] * factor, 3)]),
      );
    } else {
      const food = foodId === null ? null : (await getFoods(userId, [foodId], client)).get(foodId);
      if (!food) throw foodMissing();
      name = food.name;
      amounts = amountsFor(food, change.quantity, change.unit);
    }

    await client.query(
      `UPDATE diary_entries SET meal_type = $2, food_id = $3, food = $4, quantity = $5, quantity_unit = $6,
         ${NUTRIENTS.map((key, i) => `${key} = $${i + 7}`).join(", ")}
       WHERE id = $1`,
      [entryId, change.mealType, foodId, name, change.quantity, change.unit, ...NUTRIENTS.map((key) => amounts[key])],
    );
    return true;
  });
}

export async function deleteEntry(userId, entryId) {
  const deleted = await pool.query("DELETE FROM diary_entries WHERE id = $1 AND user_id = $2", [entryId, userId]);
  return deleted.rowCount > 0;
}

// Fibre and iron are not kept in plans, so they come from the food as it is now.
function extras(food, quantity, unit) {
  const unknown = { fibre: 0, iron: null };
  if (!food) return unknown;
  try {
    const { fibre, iron } = amountsFor(food, quantity, unit);
    return { fibre, iron };
  } catch (error) {
    if (!error.expose) throw error;
    return unknown;
  }
}

// Returns null if the plan is not this user's.
export async function copyPlan(userId, date, planId, mealType) {
  const owned = await pool.query("SELECT 1 FROM meal_plans WHERE id = $1 AND user_id = $2", [planId, userId]);
  if (owned.rowCount === 0) return null;
  const { rows } = await pool.query(
    "SELECT * FROM meal_items WHERE plan_id = $1 AND ($2::text IS NULL OR meal_type = $2) ORDER BY id",
    [planId, mealType ?? null],
  );
  if (rows.length === 0) throw new HttpError(400, "That plan has nothing to copy for this meal.");

  await transaction(async (client) => {
    const foods = await getFoods(
      userId,
      rows.map((row) => row.food_id),
      client,
    );
    for (const row of rows) {
      const { meal_type, food_id, food: name, quantity, quantity_unit: unit } = row;
      const { calories, proteins, carbs, fats } = row;
      await insert(client, userId, date, {
        ...{
          mealType: meal_type,
          foodId: food_id,
          name,
          quantity,
          unit,
          calories,
          proteins,
          carbs,
          fats,
        },
        ...extras(foods.get(food_id), quantity, unit),
      });
    }
  });
  return getDay(userId, date);
}

// Returns null if the saved meal is not this user's.
export async function addSavedMeal(userId, date, savedMealId, mealType) {
  const meal = await getSavedMeal(userId, savedMealId);
  if (!meal) return null;
  const usable = meal.items.filter((item) => item.calories !== null);
  if (usable.length === 0) throw new HttpError(400, "That saved meal has no foods that can be added.");
  await transaction(async (client) => {
    for (const item of usable) await insert(client, userId, date, { ...item, mealType });
  });
  return getDay(userId, date);
}
