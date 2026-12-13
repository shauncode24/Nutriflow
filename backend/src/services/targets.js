// Daily targets from a profile. Calories by Mifflin–St Jeor; a guide, not medical advice.
const ACTIVITY = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};
const GOAL_KCAL = { lose: -500, maintain: 0, gain: 300 };
const PROTEIN_PER_KG = { lose: 1.6, maintain: 1.2, gain: 1.6 };
// Lowest daily calories suggested without supervision.
const FLOOR = { female: 1200, male: 1500 };

export function targetsFor({ sex, age, heightCm, weightKg, activity, goal }) {
  const bmr = 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === "male" ? 5 : -161);
  const calories = Math.round(Math.max(bmr * ACTIVITY[activity] + GOAL_KCAL[goal], FLOOR[sex]));
  const proteins = Math.round(Math.min(PROTEIN_PER_KG[goal] * weightKg, (calories * 0.35) / 4));
  const fats = Math.round((calories * 0.27) / 9);
  return {
    calories,
    proteins,
    fats,
    carbs: Math.max(Math.round((calories - 4 * proteins - 9 * fats) / 4), 0),
    fibre: Math.round((calories / 1000) * 14),
    // ICMR-NIN 2020: 19 mg for men and 29 mg for women; less for women past child-bearing age.
    iron: sex === "female" && age <= 50 ? 29 : 19,
  };
}
