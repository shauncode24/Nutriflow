import { z } from "zod";
import { id, quantity, text } from "./schemas.js";

export const savedMeal = z.object({
  name: z.string().trim().min(1, "Enter a name.").max(100, "Name is too long."),
  items: z
    .array(z.object({ foodId: id, quantity, unit: text(50) }))
    .min(1, "Add at least one food.")
    .max(50, "A saved meal can hold 50 foods."),
});
export const savedMealParams = z.object({ mealId: id });
