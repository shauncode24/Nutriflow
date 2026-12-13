import * as meals from "../services/savedMealService.js";

const missing = (res) => res.status(404).json({ error: "Saved meal not found" });

export const list = async (req, res) => res.json(await meals.listSavedMeals(req.userId));

export const create = async (req, res) => res.status(201).json(await meals.createSavedMeal(req.userId, req.valid.body));

export const update = async (req, res) => {
  const meal = await meals.updateSavedMeal(req.userId, req.valid.params.mealId, req.valid.body);
  if (!meal) return missing(res);
  res.json(meal);
};

export const remove = async (req, res) => {
  if (!(await meals.deleteSavedMeal(req.userId, req.valid.params.mealId))) return missing(res);
  res.json({ message: "Saved meal deleted" });
};
