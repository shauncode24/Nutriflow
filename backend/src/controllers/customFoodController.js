import * as foods from "../services/customFoodService.js";

const missing = (res) => res.status(404).json({ error: "Food not found" });

export const list = async (req, res) => res.json(await foods.listCustomFoods(req.userId));

export const create = async (req, res) => {
  const food = await foods.createCustomFood(req.userId, req.valid.body);
  if (!food) return res.status(400).json({ error: `You can keep up to ${foods.MAX_CUSTOM_FOODS} foods.` });
  res.status(201).json(food);
};

export const update = async (req, res) => {
  const food = await foods.updateCustomFood(req.userId, req.valid.params.foodId, req.valid.body);
  if (!food) return missing(res);
  res.json(food);
};

export const remove = async (req, res) => {
  if (!(await foods.deleteCustomFood(req.userId, req.valid.params.foodId))) return missing(res);
  res.json({ message: "Food deleted" });
};
