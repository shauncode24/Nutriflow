// Stand-ins for what Gemini returns.
const text = [
  "summary", "insight1", "insight2", "insight3", "suggestion1", "suggestion2", "suggestion3",
  "breakfast", "lunch", "dinner", "snacks", "nutrientInsights",
];

export const INSIGHTS = {
  ...Object.fromEntries(text.map((key) => [key, "Fine."])),
  proteins: "low",
  carbs: "high",
  fats: "medium",
  calories: "medium",
  dietRating: "Yellow",
  processedFoodScore: "Low",
};

export const MOMOS = {
  is_food: true,
  name: "Vegetable momos",
  aliases: ["momos", "veg momo"],
  kcal_100g: 180,
  protein_100g: 6,
  carbs_100g: 28,
  fat_100g: 5,
  fibre_100g: 2,
  serving_unit: "piece",
  serving_grams: 30,
};
