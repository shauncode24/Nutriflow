import { searchFoods, toPublicFood, reportFood } from "../services/foodService.js";
import { resolveFood } from "../services/foodLookupService.js";

export const search = async (req, res) => {
  const rows = await searchFoods(req.userId, req.valid.query.q);
  res.json(rows.map(toPublicFood));
};

export const resolve = async (req, res) => {
  res.json(await resolveFood(req.userId, req.valid.body.text));
};

// A reported food leaves the reporter's search at once, and everyone's after enough reports.
export const report = async (req, res) => {
  if (!(await reportFood(req.userId, req.valid.params.foodId))) return res.status(404).json({ error: "Food not found" });
  res.json({ message: "Thanks. We'll check this food." });
};
