import pool from "../config/db.js";
import { transaction } from "../config/transaction.js";
import { listPlans, loadPlan, saveItems } from "../services/planService.js";

export const MAX_PLANS = 100;
const missing = (res) => res.status(404).json({ error: "Plan not found" });

export const getPlans = async (req, res) => {
  res.json(await listPlans(req.userId));
};

export const getPlan = async (req, res) => {
  const plan = await loadPlan(req.valid.params.planId, req.userId);
  if (!plan) return missing(res);
  res.json(plan);
};

export const createPlan = async (req, res) => {
  const { name, items } = req.valid.body;
  const count = await pool.query("SELECT count(*)::int AS n FROM meal_plans WHERE user_id = $1", [req.userId]);
  if (count.rows[0].n >= MAX_PLANS) {
    return res.status(400).json({ error: `You can keep up to ${MAX_PLANS} plans. Delete one first.` });
  }
  const planId = await transaction(async (client) => {
    const created = await client.query("INSERT INTO meal_plans (user_id, plan_name) VALUES ($1, $2) RETURNING id", [
      req.userId,
      name,
    ]);
    await saveItems(client, req.userId, created.rows[0].id, items);
    return created.rows[0].id;
  });
  res.status(201).json(await loadPlan(planId, req.userId));
};

export const updatePlan = async (req, res) => {
  const { name, items } = req.valid.body;
  const { planId } = req.valid.params;
  const found = await transaction(async (client) => {
    const updated = await client.query("UPDATE meal_plans SET plan_name = $1 WHERE id = $2 AND user_id = $3", [
      name,
      planId,
      req.userId,
    ]);
    if (updated.rowCount === 0) return false;
    await saveItems(client, req.userId, planId, items);
    return true;
  });
  if (!found) return missing(res);
  res.json(await loadPlan(planId, req.userId));
};

export const deletePlan = async (req, res) => {
  const deleted = await pool.query("DELETE FROM meal_plans WHERE id = $1 AND user_id = $2", [
    req.valid.params.planId,
    req.userId,
  ]);
  if (deleted.rowCount === 0) return missing(res);
  res.json({ message: "Plan deleted" });
};
