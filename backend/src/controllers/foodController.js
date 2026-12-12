import pool from "../config/db.js";
import { fetchNutritionData } from "../services/nutritionService.js";

// In-memory draft food store, keyed by userId. Phase 3.1 replaces it.
export const foods = {};

const ownsPlan = async (planId, userId) =>
  (await pool.query("SELECT 1 FROM meal_plans WHERE id = $1 AND user_id = $2", [planId, userId])).rowCount > 0;

export const addFood = async (req, res) => {
  try {
    const { food, time, index, quantity, unit, qtychange } = req.body;

    if (!food || !time || !quantity || !unit) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const userId = req.userId;
    const planId = index ?? null;
    if (planId !== null && !(await ownsPlan(planId, userId))) {
      return res.status(404).json({ error: "Plan not found" });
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
    const isChange = qtychange !== undefined && qtychange !== null;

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
  } catch (error) {
    console.error("Add food error:", error.message);
    res.status(500).json({ error: "Failed to add or update food", details: error.message });
  }
};

// Unsaved items only. Saved plans are read through /getplan/:planId.
export const getFood = (req, res) => {
  res.json(foods[req.userId] ?? []);
};

export const deleteFood = async (req, res) => {
  try {
    const userId = req.userId;
    const { id, index } = req.body;

    if (!index && foods[userId]) {
      const foodId = parseInt(id);
      foods[userId] = foods[userId].filter((f) => f.id !== foodId);
      return res.status(200).json({ message: "Food deleted from memory" });
    }

    await pool.query(
      `DELETE FROM meal_items i USING meal_plans p
       WHERE i.plan_id = p.id AND p.user_id = $2 AND i.id = $1`,
      [id, userId]
    );
    res.status(200).json({ message: "Food deleted" });
  } catch (err) {
    console.error("Delete food error:", err.message);
    res.status(500).json({ error: "Failed to delete food" });
  }
};

export const clearFoods = (req, res) => {
  delete foods[req.userId];
  res.status(200).json({ message: "Drafts cleared" });
};
