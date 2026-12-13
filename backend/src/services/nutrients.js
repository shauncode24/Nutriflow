import { HttpError } from "../config/httpError.js";
import { toPublicFood } from "./foodService.js";

export const NUTRIENTS = ["calories", "proteins", "carbs", "fats", "fibre", "iron"];
export const round = (value, places = 2) => Math.round(value * 10 ** places) / 10 ** places;

// Everything in a quantity of a food, in grams or in the food's own serving. Iron is null if unknown.
export function amountsFor(row, quantity, unit) {
  const { per100g, serving, servingUnit, name } = toPublicFood(row);
  const basis = unit === "g" ? per100g : unit === servingUnit ? serving : null;
  if (!basis) throw new HttpError(400, `${name} can't be measured in ${unit}.`);
  const factor = unit === "g" ? quantity / 100 : quantity;
  return Object.fromEntries(
    NUTRIENTS.map((key) => {
      if (key === "iron") return [key, basis.iron === null ? null : round(basis.iron * factor, 3)];
      return [key, round((basis[key] ?? 0) * factor)];
    }),
  );
}
