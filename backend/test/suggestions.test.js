// PLAN.md Phase 5: complete my plate.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { addTestFood, pool, signUp } from "./helpers/app.js";

const DATE = "2026-05-04";
const PROFILE = {
  sex: "female",
  age: 30,
  heightCm: 160,
  weightKg: 60,
  activity: "light",
  goal: "maintain",
};
let owner, other, chana, secret, impossible;

beforeAll(async () => {
  [owner, other] = [await signUp("plate-owner"), await signUp("plate-other")];
  chana = await addTestFood("Plate chana");
  // Far more protein and iron per calorie than any other test food, so it ranks first.
  await pool.query(`UPDATE foods SET serving_protein = 40, serving_iron = 12, iron_100g = 8 WHERE id = $1`, [chana]);
  // More energy in its protein than in the whole dish, as some INDB soups claim.
  impossible = await addTestFood("Plate soup", { kcal: 40 });
  await pool.query("UPDATE foods SET protein_100g = 20, serving_protein = 30, serving_iron = 15 WHERE id = $1", [
    impossible,
  ]);
  const custom = {
    name: "Plate secret",
    basis: "serving",
    calories: 50,
    proteins: 12,
    carbs: 0,
    fats: 0,
  };
  secret = (
    await other
      .post("/foods/custom")
      .send({ ...custom, servingUnit: "piece" })
      .expect(201)
  ).body.id;
  await owner.put("/profile").send(PROFILE).expect(200);
});
afterAll(() => pool.end());

const suggest = async (user, extra = "") => (await user.get(`/suggestions?date=${DATE}${extra}`).expect(200)).body;

describe("complete my plate", () => {
  it("asks for a profile first", async () => {
    expect(await suggest(other)).toEqual({ needsProfile: true });
  });

  it("offers dishes for what is left today, and never anyone's own foods", async () => {
    const body = await suggest(owner, "&nutrient=iron");
    expect(body.nutrient).toBe("iron");
    expect(body.remaining.iron).toBe(29);
    expect(body.foods[0].id).toBe(chana);
    expect(body.foods.map((f) => f.id)).not.toContain(impossible);
    expect((await suggest(owner, "&nutrient=proteins")).foods.map((f) => f.id)).not.toContain(secret);
  });

  it("leaves out what was already eaten, and counts it", async () => {
    const items = [{ foodId: chana, mealType: "Lunch", quantity: 1, unit: "bowl" }];
    await owner.post("/diary").send({ date: DATE, items }).expect(201);
    const body = await suggest(owner, "&nutrient=iron");
    expect(body.remaining.iron).toBe(17);
    expect(body.foods.map((f) => f.id)).not.toContain(chana);
  });

  it("refuses bad input", async () => {
    await owner.get(`/suggestions?date=${DATE}&nutrient=gold`).expect(400);
    await owner.get("/suggestions").expect(400);
  });
});
