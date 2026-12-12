import { getInsights as analyse } from "../services/insightService.js";
import { loadPlan } from "../services/planService.js";

export const getInsights = async (req, res) => {
  const plan = await loadPlan(req.valid.params.planId, req.userId);
  if (!plan) return res.status(404).json({ error: "Plan not found" });
  res.json({ plan, insights: await analyse(plan.id, plan.items) });
};
