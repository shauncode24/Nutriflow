// PLAN.md Phase 5: custom foods are private to their owner.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { pool, signUp } from "./helpers/app.js";
import { generateJson } from "../src/services/geminiClient.js";

vi.mock("../src/services/geminiClient.js", () => ({ generateJson: vi.fn() }));

const LADOO = {
  name: "Zebra ladoo",
  basis: "serving",
  calories: 180,
  proteins: 4,
  carbs: 20,
  fats: 9,
  fibre: 1,
  servingUnit: "ladoo",
  servingGrams: 40,
};
const POWDER = {
  name: "Zebra powder",
  basis: "100g",
  calories: 400,
  proteins: 70,
  carbs: 10,
  fats: 8,
};

let owner, other, ladoo;
beforeAll(async () => {
  [owner, other] = [await signUp("custom-owner"), await signUp("custom-other")];
  ladoo = (await owner.post("/foods/custom").send(LADOO).expect(201)).body;
});
afterAll(() => pool.end());

const item = (extra) => ({
  foodId: ladoo.id,
  mealType: "Snack",
  quantity: 2,
  unit: "ladoo",
  ...extra,
});
const found = async (user) => (await user.get("/foods/search?q=zebra").expect(200)).body;

describe("a custom food", () => {
  it("is listed, searched and resolved for its owner", async () => {
    expect((await owner.get("/foods/custom").expect(200)).body).toEqual([expect.objectContaining(LADOO)]);
    const [result] = await found(owner);
    expect(result).toMatchObject({
      id: ladoo.id,
      isCustom: true,
      serving: { calories: 180 },
    });
    expect(result.per100g.calories).toBe(450);
    expect((await owner.post("/foods/resolve").send({ text: "zebra ladoo" }).expect(200)).body.id).toBe(ladoo.id);
  });

  it("can have a serving of unknown weight, or no serving at all", async () => {
    const piece = { ...LADOO, name: "Weightless pedha", servingGrams: null };
    const { body } = await owner.post("/foods/custom").send(piece).expect(201);
    const plan = { name: "p", items: [item({ foodId: body.id, quantity: 1 })] };
    expect((await owner.post("/plans").send(plan).expect(201)).body.calories).toBe(180);
    await owner
      .post("/plans")
      .send({ name: "p", items: [item({ foodId: body.id, unit: "g" })] })
      .expect(400);
    const powder = (await owner.post("/foods/custom").send(POWDER).expect(201)).body;
    expect(powder).toMatchObject({ calories: 400, servingUnit: null });
  });

  it("never reaches anyone else", async () => {
    expect((await other.get("/foods/custom").expect(200)).body).toEqual([]);
    expect(await found(other)).toEqual([]);
    await other.put(`/foods/custom/${ladoo.id}`).send(LADOO).expect(404);
    await other.delete(`/foods/custom/${ladoo.id}`).expect(404);
    await other
      .post("/plans")
      .send({ name: "p", items: [item()] })
      .expect(404);
    await other.post(`/foods/${ladoo.id}/report`).expect(404);
  });

  it("is not reused when someone else looks up the same name", async () => {
    generateJson.mockResolvedValue({
      is_food: true,
      name: "Zebra ladoo",
      aliases: [],
      kcal_100g: 400,
      protein_100g: 8,
      carbs_100g: 50,
      fat_100g: 18,
      fibre_100g: 2,
      serving_unit: "piece",
      serving_grams: 30,
    });
    const { body } = await other.post("/foods/resolve").send({ text: "zebra ladoo" }).expect(200);
    expect(body.id).not.toBe(ladoo.id);
    expect(body.isCustom).toBe(false);
    const { rows } = await pool.query("SELECT user_aliases FROM foods WHERE id = $1", [ladoo.id]);
    expect(rows[0].user_aliases).toEqual([]);
  });

  it("leaves saved plans as they were when edited or deleted", async () => {
    const plan = (
      await owner
        .post("/plans")
        .send({ name: "Keep", items: [item()] })
        .expect(201)
    ).body;
    await owner
      .put(`/foods/custom/${ladoo.id}`)
      .send({ ...LADOO, calories: 100 })
      .expect(200);
    expect((await owner.get(`/plans/${plan.id}`).expect(200)).body.calories).toBe(360);
    await owner.delete(`/foods/custom/${ladoo.id}`).expect(200);
    const after = (await owner.get(`/plans/${plan.id}`).expect(200)).body;
    expect(after.items[0]).toMatchObject({
      name: "Zebra ladoo",
      calories: 360,
      foodId: null,
    });
  });

  it.each([
    ["no name", { ...LADOO, name: " " }],
    ["a negative value", { ...LADOO, proteins: -1 }],
    ["a serving without a name", { ...LADOO, servingUnit: null }],
    ["grams as the serving", { ...LADOO, servingUnit: "g" }],
    ["more than 900 kcal in 100 g", { ...POWDER, calories: 901 }],
    ["more nutrients than food", { ...LADOO, servingGrams: 10 }],
    ["half a serving for 100 g figures", { ...POWDER, servingUnit: "scoop" }],
  ])("is refused with %s", async (name, body) => {
    await owner.post("/foods/custom").send(body).expect(400);
  });
});
