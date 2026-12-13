import { z } from "zod";
import { text } from "./schemas.js";

const amount = (name) =>
  z
    .number(`Enter ${name}.`)
    .min(0, "Values cannot be negative.")
    .max(5000, "That value is too large.")
    .transform((value) => Math.round(value * 100) / 100);

export const customFood = z
  .object({
    name: z.string().trim().min(2, "Enter a name.").max(100, "Name is too long."),
    basis: z.enum(["serving", "100g"]),
    calories: amount("the calories"),
    proteins: amount("the protein"),
    carbs: amount("the carbs"),
    fats: amount("the fat"),
    fibre: amount("the fibre").nullish(),
    iron: z.number().min(0).max(1000).nullish(),
    servingUnit: text(30)
      .refine((unit) => !/^(g|gm|grams?)$/i.test(unit), "Name the serving, such as bowl or piece.")
      .nullish(),
    servingGrams: z
      .number()
      .min(1, "A serving weighs at least 1 g.")
      .max(2000, "A serving weighs at most 2000 g.")
      .nullish(),
  })
  .superRefine((food, context) => {
    const reject = (path, message) => context.addIssue({ code: "custom", path: [path], message });
    if (food.basis === "serving" && !food.servingUnit) return reject("servingUnit", "Name the serving.");
    if (food.basis === "100g" && Boolean(food.servingUnit) !== Boolean(food.servingGrams)) {
      const missing = food.servingUnit ? "servingGrams" : "servingUnit";
      return reject(missing, "Give both the serving name and its weight, or neither.");
    }
    // Without a weight there is nothing to check the figures against.
    if (food.basis === "serving" && !food.servingGrams) return undefined;
    const per100 = food.basis === "100g" ? 1 : 100 / food.servingGrams;
    if (food.calories * per100 > 900) return reject("calories", "That is more than 900 kcal in 100 g.");
    const grams = (food.proteins + food.carbs + food.fats + (food.fibre ?? 0)) * per100;
    if (grams > 100.5) return reject("proteins", "Protein, carbs, fat and fibre weigh more than the food itself.");
    return undefined;
  });
