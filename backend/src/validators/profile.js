import { z } from "zod";

const between = (name, min, max) =>
  z
    .number(`Enter your ${name}.`)
    .min(min, `Your ${name} must be at least ${min}.`)
    .max(max, `Your ${name} must be at most ${max}.`);

export const weight = between("weight", 30, 300).transform((value) => Math.round(value * 100) / 100);

export const profile = z.object({
  sex: z.enum(["female", "male"], "Choose female or male."),
  age: between("age", 18, 100).int("Enter your age in whole years."),
  heightCm: between("height", 100, 250),
  weightKg: weight,
  activity: z.enum(["sedentary", "light", "moderate", "active", "very_active"], "Choose an activity level."),
  goal: z.enum(["lose", "maintain", "gain"], "Choose a goal."),
});
