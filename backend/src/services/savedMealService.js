import pool from "../config/db.js";
import { transaction } from "../config/transaction.js";
import { HttpError } from "../config/httpError.js";
import { getFoods, toPublicFood } from "./foodService.js";
import { amountsFor } from "./nutrients.js";

// Figures for one item as the food stands now, or nothing if it can no longer be measured that way.
function describe(item, food) {
  const { food_id: foodId, quantity, unit } = item;
  const base = {
    foodId,
    name: food.name,
    quantity,
    unit,
    food: toPublicFood(food),
  };
  try {
    return { ...base, ...amountsFor(food, quantity, unit) };
  } catch (error) {
    if (!error.expose) throw error;
    return { ...base, calories: null };
  }
}

export async function listSavedMeals(userId, mealId = null) {
  const meals = await pool.query(
    "SELECT id, name FROM saved_meals WHERE user_id = $1 AND ($2::int IS NULL OR id = $2) ORDER BY lower(name), id",
    [userId, mealId],
  );
  const items = await pool.query("SELECT * FROM saved_meal_items WHERE saved_meal_id = ANY($1::int[]) ORDER BY id", [
    meals.rows.map((meal) => meal.id),
  ]);
  const foods = await getFoods(
    userId,
    items.rows.map((item) => item.food_id),
  );

  return meals.rows.map((meal) => {
    const own = items.rows
      .filter((item) => item.saved_meal_id === meal.id && foods.has(item.food_id))
      .map((item) => describe(item, foods.get(item.food_id)));
    return {
      ...meal,
      calories: own.reduce((sum, item) => sum + (item.calories ?? 0), 0),
      items: own,
    };
  });
}

export const getSavedMeal = async (userId, mealId) => (await listSavedMeals(userId, mealId))[0] ?? null;

async function writeItems(client, userId, mealId, items) {
  const foods = await getFoods(
    userId,
    items.map((item) => item.foodId),
    client,
  );
  await client.query("DELETE FROM saved_meal_items WHERE saved_meal_id = $1", [mealId]);
  for (const item of items) {
    const food = foods.get(item.foodId);
    if (!food) throw new HttpError(404, "Food not found");
    // Refuses a unit the food does not have.
    amountsFor(food, item.quantity, item.unit);
    await client.query(
      "INSERT INTO saved_meal_items (saved_meal_id, food_id, quantity, unit) VALUES ($1, $2, $3, $4)",
      [mealId, item.foodId, item.quantity, item.unit],
    );
  }
}

export async function createSavedMeal(userId, { name, items }) {
  const mealId = await transaction(async (client) => {
    const { rows } = await client.query("INSERT INTO saved_meals (user_id, name) VALUES ($1, $2) RETURNING id", [
      userId,
      name,
    ]);
    await writeItems(client, userId, rows[0].id, items);
    return rows[0].id;
  });
  return getSavedMeal(userId, mealId);
}

// Returns null if the saved meal is not this user's.
export async function updateSavedMeal(userId, mealId, { name, items }) {
  const found = await transaction(async (client) => {
    const updated = await client.query("UPDATE saved_meals SET name = $1 WHERE id = $2 AND user_id = $3", [
      name,
      mealId,
      userId,
    ]);
    if (updated.rowCount === 0) return false;
    await writeItems(client, userId, mealId, items);
    return true;
  });
  return found ? getSavedMeal(userId, mealId) : null;
}

export async function deleteSavedMeal(userId, mealId) {
  const deleted = await pool.query("DELETE FROM saved_meals WHERE id = $1 AND user_id = $2", [mealId, userId]);
  return deleted.rowCount > 0;
}
