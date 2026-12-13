import { z } from "zod";
import { date, id, mealType, quantity, text } from "./schemas.js";

const item = z.object({ foodId: id, mealType, quantity, unit: text(50) });

export const diaryDay = z.object({ date });
export const diaryAdd = z.object({
  date,
  items: z.array(item).min(1, "Add at least one food.").max(50),
});
export const diaryEdit = item.extend({ foodId: id.nullish() });
export const diaryFromPlan = z.object({
  date,
  planId: id,
  mealType: mealType.nullish(),
});
export const diaryFromSavedMeal = z.object({ date, savedMealId: id, mealType });
export const entryParams = z.object({ entryId: id });
