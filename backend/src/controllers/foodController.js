import pool from "../config/db.js";
import { fetchNutritionData } from "../services/nutritionService.js";

// In-memory draft food store, keyed by userId. Phase 3.1 replaces it.
export const foods = {};

const ownsPlan = async (planId, userId) =>
  (await pool.query("SELECT 1 FROM meal_plans WHERE id = $1 AND user_id = $2", [planId, userId])).rowCount > 0;

// True when the item is in this plan and the plan is the user's.
const ownsItem = async (itemId, planId, userId) =>
  (
    await pool.query(
      `SELECT 1 FROM meal_items i JOIN meal_plans p ON p.id = i.plan_id
       WHERE i.id = $1::bigint AND p.id = $2 AND p.user_id = $3`,
      [itemId, planId, userId]
    )
  ).rowCount > 0;

export const addFood = async (req, res) => {
  const { food, time, quantity, unit, index: planId = null, qtychange = null } = req.valid.body;
  const userId = req.userId;
  const isChange = qtychange !== null;

  if (planId !== null) {
    if (!(await ownsPlan(planId, userId))) return res.status(404).json({ error: "Plan not found" });
    if (isChange && !(await ownsItem(qtychange, planId, userId))) {
      return res.status(404).json({ error: "Food not found" });
    }
  } else if (isChange && !foods[userId]?.some((f) => f.id === qtychange)) {
    return res.status(404).json({ error: "Food not found" });
  }

  const nutrition = await fetchNutritionData(quantity, unit, food);
  const item = {
    meal_type: time,
    food,
    calories: nutrition.calories,
    fats: nutrition.fat,
    proteins: nutrition.protein,
    carbs: nutrition.carbs,
    quantity,
    quantity_unit: unit,
  };

  if (planId === null) {
    // New plan: keep the item as a draft until the plan is saved.
    foods[userId] ??= [];
    if (isChange) {
      foods[userId] = foods[userId].map((f) => (f.id === qtychange ? { ...item, id: qtychange } : f));
    } else {
      foods[userId].push({ ...item, id: Date.now() });
    }
  } else if (isChange) {
    await pool.query(
      "UPDATE meal_items SET calories = $1, proteins = $2, carbs = $3, fats = $4, quantity = $5, quantity_unit = $6 WHERE id = $7 AND plan_id = $8",
      [item.calories, item.proteins, item.carbs, item.fats, quantity, unit, qtychange, planId]
    );
  } else {
    await pool.query(
      "INSERT INTO meal_items (plan_id, meal_type, food, calories, fats, proteins, carbs, quantity, quantity_unit) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)",
      [planId, time, food, item.calories, item.fats, item.proteins, item.carbs, quantity, unit]
    );
  }

  res.status(200).json({ message: "Food added or updated successfully" });
};

// Unsaved items only. Saved plans are read through /getplan/:planId.
export const getFood = (req, res) => {
  res.json(foods[req.userId] ?? []);
};

export const deleteFood = async (req, res) => {
  const { id, index: planId = null } = req.valid.body;
  const userId = req.userId;

  if (planId === null && foods[userId]?.some((f) => f.id === id)) {
    foods[userId] = foods[userId].filter((f) => f.id !== id);
    return res.status(200).json({ message: "Food deleted from memory" });
  }

  const deleted = await pool.query(
    `DELETE FROM meal_items i USING meal_plans p
     WHERE i.plan_id = p.id AND i.id = $1::bigint AND p.user_id = $2 AND ($3::int IS NULL OR p.id = $3)`,
    [id, userId, planId]
  );
  if (deleted.rowCount === 0) return res.status(404).json({ error: "Food not found" });
  res.status(200).json({ message: "Food deleted" });
};

export const clearFoods = (req, res) => {
  delete foods[req.userId];
  res.status(200).json({ message: "Drafts cleared" });
};
