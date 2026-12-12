import pool from "../config/db.js";
import { transaction } from "../config/transaction.js";
import { foods } from "./foodController.js";

export const addMeal = async (req, res) => {
  const userId = req.userId;
  const { selectedPlanId = null, planName } = req.valid.body;
  const drafts = foods[userId] ?? [];

  const found = await transaction(async (client) => {
    let planId = selectedPlanId;
    if (planId !== null) {
      const updated = await client.query("UPDATE meal_plans SET plan_name = $1 WHERE id = $2 AND user_id = $3", [
        planName,
        planId,
        userId,
      ]);
      if (updated.rowCount === 0) return false;
    } else {
      const created = await client.query("INSERT INTO meal_plans (user_id, plan_name) VALUES ($1, $2) RETURNING id", [
        userId,
        planName,
      ]);
      planId = created.rows[0].id;
    }

    for (const item of drafts) {
      await client.query(
        "INSERT INTO meal_items (plan_id, meal_type, food, calories, fats, proteins, carbs, quantity, quantity_unit) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)",
        [planId, item.meal_type, item.food, item.calories, item.fats, item.proteins, item.carbs, item.quantity, item.quantity_unit]
      );
    }
    return true;
  });

  if (!found) return res.status(404).json({ error: "Plan not found" });
  foods[userId] = [];
  res.status(200).json({ message: "Meal added successfully" });
};

export const getPlans = async (req, res) => {
  const result = await pool.query(
    "SELECT id AS meal_id, plan_name, created_at, calories, proteins, carbs, fats FROM meal_plan_totals WHERE user_id = $1 ORDER BY id",
    [req.userId]
  );
  res.json(result.rows);
};

export const getPlan = async (req, res) => {
  const userId = req.userId;
  const { planId } = req.valid.params;

  const plan = await pool.query("SELECT plan_name FROM meal_plans WHERE id = $1 AND user_id = $2", [planId, userId]);
  if (plan.rowCount === 0) return res.status(404).json({ error: "Plan not found" });

  const items = await pool.query("SELECT * FROM meal_items WHERE plan_id = $1 ORDER BY id", [planId]);

  // Clear any existing draft foods to avoid confusion
  delete foods[userId];

  res.status(200).json({ items: items.rows, name: plan.rows[0].plan_name });
};

export const deletePlan = async (req, res) => {
  const deleted = await pool.query("DELETE FROM meal_plans WHERE id = $1 AND user_id = $2", [
    req.valid.body.index,
    req.userId,
  ]);
  if (deleted.rowCount === 0) return res.status(404).json({ error: "Plan not found" });
  res.status(200).json({ message: "Plan deleted" });
};
