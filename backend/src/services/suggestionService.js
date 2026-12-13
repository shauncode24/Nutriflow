// "Complete my plate": real dishes that fill what is left of today's protein, fibre or iron.
import { getDay } from "./diaryService.js";
import { dishesFor, toPublicFood } from "./foodService.js";
import { round } from "./nutrients.js";

const FOCUS = ["proteins", "fibre", "iron"];
const COUNT = 6;
// A serving must give at least this much to be worth suggesting.
const WORTHWHILE = { proteins: 5, fibre: 3, iron: 1.5 };
// Dishes up to this size stay on offer when the day's calories are nearly used.
const SMALL_DISH = 250;

export async function suggest(userId, date, nutrient) {
  const { targets, totals, entries } = await getDay(userId, date);
  if (!targets) return { needsProfile: true };

  const remaining = Object.fromEntries(
    ["calories", ...FOCUS].map((key) => [key, Math.max(round(targets[key] - totals[key], 1), 0)]),
  );
  // Without a choice, the one furthest from its target.
  const share = (key) => remaining[key] / targets[key];
  const focus = nutrient ?? FOCUS.reduce((a, b) => (share(b) > share(a) ? b : a));
  if (remaining[focus] === 0) return { nutrient: focus, remaining, foods: [] };

  const eaten = new Set(entries.map((entry) => entry.foodId));
  const budget = Math.max(remaining.calories, SMALL_DISH);
  // Most of the missing nutrient for the fewest calories.
  const score = ({ serving }) => Math.min(serving[focus], remaining[focus]) / Math.max(serving.calories, 50);

  const foods = (await dishesFor(userId))
    .map(toPublicFood)
    .filter((f) => !eaten.has(f.id) && f.serving.calories <= budget && f.serving[focus] >= WORTHWHILE[focus])
    .sort((a, b) => score(b) - score(a))
    .slice(0, COUNT);
  return { nutrient: focus, remaining, foods };
}
