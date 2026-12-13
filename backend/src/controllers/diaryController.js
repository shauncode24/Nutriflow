import * as diary from "../services/diaryService.js";

const missing = (res, what) => res.status(404).json({ error: `${what} not found` });

export const day = async (req, res) => res.json(await diary.getDay(req.userId, req.valid.query.date));

export const add = async (req, res) => {
  const { date, items } = req.valid.body;
  res.status(201).json(await diary.addFoods(req.userId, date, items));
};

export const update = async (req, res) => {
  if (!(await diary.updateEntry(req.userId, req.valid.params.entryId, req.valid.body))) return missing(res, "Entry");
  res.json({ message: "Entry updated" });
};

export const remove = async (req, res) => {
  if (!(await diary.deleteEntry(req.userId, req.valid.params.entryId))) return missing(res, "Entry");
  res.json({ message: "Entry deleted" });
};

export const fromPlan = async (req, res) => {
  const { date, planId, mealType } = req.valid.body;
  const result = await diary.copyPlan(req.userId, date, planId, mealType);
  if (!result) return missing(res, "Plan");
  res.status(201).json(result);
};

export const fromSavedMeal = async (req, res) => {
  const { date, savedMealId, mealType } = req.valid.body;
  const result = await diary.addSavedMeal(req.userId, date, savedMealId, mealType);
  if (!result) return missing(res, "Saved meal");
  res.status(201).json(result);
};
