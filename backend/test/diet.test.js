// PLAN.md Phase 3: plans, the food fallback and cached insights.
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { addTestFood, pool, signUp } from "./helpers/app.js";
import { INSIGHTS, MOMOS } from "./helpers/answers.js";
import { generateJson } from "../src/services/geminiClient.js";

vi.mock("../src/services/geminiClient.js", () => ({ generateJson: vi.fn() }));

const NOT_FOUND = "We couldn't find that food. Check the spelling or try another name.";
let user, dal, rice, fried;

beforeAll(async () => {
  user = await signUp("diet");
  dal = await addTestFood("Toor dal", { kcal: 120 });
  rice = await addTestFood("Steamed rice", { kcal: 130 });
  fried = await addTestFood("Fried vada", { estimated: true });
});
// Braces matter: a function returned from beforeEach is run as a clean-up.
beforeEach(() => {
  generateJson.mockReset();
});
afterAll(() => pool.end());

const resolve = (text) => user.post("/foods/resolve").send({ text });
const count = async (table) => (await pool.query(`SELECT count(*)::int AS n FROM ${table}`)).rows[0].n;

describe("plans", () => {
  const item = (extra) => ({ foodId: dal, mealType: "Lunch", quantity: 2, unit: "bowl", ...extra });

  it("calculates nutrients on the server, keeps decimals and survives a rename", async () => {
    const created = await user
      .post("/plans")
      .send({ name: "Day", items: [item({ calories: 1 }), item({ unit: "g", quantity: "50.5" })] })
      .expect(201);
    expect(created.body.items.map((i) => [i.quantity, i.calories])).toEqual([
      [2, 360],
      [50.5, 60.6],
    ]);
    expect(created.body.calories).toBe(420.6);

    // Picking a different food for an item renames it and recalculates.
    const [first, second] = created.body.items;
    const updated = await user
      .put(`/plans/${created.body.id}`)
      .send({ name: "Day 2", items: [item({ id: first.id, foodId: rice, quantity: 1.5 }), item({ id: second.id, unit: "g", quantity: 50.5 })] })
      .expect(200);
    expect(updated.body.name).toBe("Day 2");
    expect(updated.body.items[0]).toMatchObject({ id: first.id, name: "Steamed rice", calories: 292.5 });
  });

  it("keeps the saved figures of an unchanged item when the food is corrected", async () => {
    const id = await addTestFood("Corrected later", { kcal: 100 });
    const { body } = await user.post("/plans").send({ name: "Snapshot", items: [item({ foodId: id, quantity: 1 })] }).expect(201);
    await pool.query("UPDATE foods SET serving_kcal = 999 WHERE id = $1", [id]);
    const again = await user.put(`/plans/${body.id}`).send({ name: "Snapshot", items: [item({ foodId: id, quantity: 1, id: body.items[0].id })] });
    expect(again.body.items[0].calories).toBe(150);
  });

  it.each([
    ["no name", { name: " ", items: [item()] }],
    ["no foods", { name: "Empty", items: [] }],
    ["a zero quantity", { name: "Zero", items: [item({ quantity: 0 })] }],
    ["a unit the food does not have", { name: "Cups", items: [item({ unit: "cups" })] }],
    ["an item without a food", { name: "Free text", items: [item({ foodId: null })] }],
  ])("refuses %s and saves nothing", async (name, body) => {
    const before = await count("meal_plans");
    body.items = body.items.map((i) => ({ ...i, foodId: i.foodId === undefined ? dal : i.foodId }));
    await user.post("/plans").send(body).expect(400);
    expect(await count("meal_plans")).toBe(before);
  });
});

describe("a missing food", () => {
  it("is not asked for while searching, or when the database is sure", async () => {
    expect((await user.get("/foods/search?q=momos").expect(200)).body).toEqual([]);
    expect((await resolve("  Toor   DAL ").expect(200)).body.id).toBe(dal);
    expect((await resolve("rice steamed").expect(200)).body.id).toBe(rice);
    expect(generateJson).not.toHaveBeenCalled();
  });

  it("is added once, without saying where it came from, and found by search afterwards", async () => {
    generateJson.mockResolvedValue(MOMOS);
    const { body } = await resolve("Veg Momos").expect(200);
    expect(body).toMatchObject({
      name: "Vegetable momos",
      isEstimated: true,
      servingUnit: "piece",
      serving: { calories: 54 },
    });
    expect(JSON.stringify(body)).not.toMatch(/source|status|AI/);

    expect((await resolve("veg momos").expect(200)).body.id).toBe(body.id);
    expect((await user.get("/foods/search?q=momos").expect(200)).body[0].id).toBe(body.id);
    expect(generateJson).toHaveBeenCalledTimes(1);
    expect(generateJson.mock.calls[0][0].prompt).toBe("veg momos");
  });

  it("reuses a food already known by the name that comes back", async () => {
    generateJson.mockResolvedValue({ ...MOMOS, name: "Toor dal", aliases: [] });
    expect((await resolve("arhar ki daal").expect(200)).body.id).toBe(dal);
    expect((await resolve("arhar ki daal").expect(200)).body.id).toBe(dal);
    expect(generateJson).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["not food", "bicycle tyre", { ...MOMOS, is_food: false }],
    ["more than 100 g per 100 g", "heavy thing", { ...MOMOS, name: "Heavy", aliases: [], carbs_100g: 99 }],
    ["calories that do not match", "odd thing", { ...MOMOS, name: "Odd", aliases: [], kcal_100g: 600 }],
    ["an impossible serving", "tiny thing", { ...MOMOS, name: "Tiny", aliases: [], serving_grams: 0.5 }],
  ])("saves nothing for %s, and does not ask twice", async (name, text, answer) => {
    const before = await count("foods");
    generateJson.mockResolvedValue(answer);
    expect((await resolve(text).expect(404)).body.error).toBe(NOT_FOUND);
    await resolve(text).expect(404);
    expect(generateJson).toHaveBeenCalledTimes(1);
    expect(await count("foods")).toBe(before);
  });

  it("can be tried again after a failure", async () => {
    generateJson.mockImplementation(async () => {
      throw new Error("timed out");
    });
    expect((await resolve("thukpa soup").expect(404)).body.error).toBe(NOT_FOUND);
    await resolve("thukpa soup").expect(404);
    expect(generateJson).toHaveBeenCalledTimes(2);
  });

  it("is hidden once reported, though saved plans keep it", async () => {
    await user.post(`/foods/${dal}/report`).expect(404);
    await user.post(`/foods/${fried}/report`).expect(200);
    expect((await user.get("/foods/search?q=fried vada").expect(200)).body.map((f) => f.id)).not.toContain(fried);
    await resolve("fried vada").expect(404);
    await user.post("/plans").send({ name: "Still usable", items: [{ foodId: fried, mealType: "Snack", quantity: 1, unit: "bowl" }] }).expect(201);
    expect(generateJson).not.toHaveBeenCalled();
  });

  it("has a daily limit for each person", async () => {
    await pool.query(
      `INSERT INTO food_lookups (user_id, query, outcome)
       SELECT id, 'x', 'failed' FROM users, generate_series(1, 30) WHERE username = 'diet'`
    );
    await resolve("one more dish").expect(404);
    expect(generateJson).not.toHaveBeenCalled();
  });
});

describe("insights", () => {
  it("are cached until the plan's foods change, and carry food data only", async () => {
    generateJson.mockResolvedValue(INSIGHTS);
    const item = { foodId: dal, mealType: "Lunch", quantity: 1, unit: "bowl" };
    const { body: plan } = await user.post("/plans").send({ name: "Secret name", items: [item] }).expect(201);

    await user.get(`/insights/${plan.id}`).expect(200);
    const again = await user.get(`/insights/${plan.id}`).expect(200);
    expect(again.body.insights).toEqual(INSIGHTS);
    expect(generateJson).toHaveBeenCalledTimes(1);
    expect(generateJson.mock.calls[0][0].prompt).not.toMatch(/Secret name|diet/);

    await user.put(`/plans/${plan.id}`).send({ name: "Secret name", items: [{ ...item, id: plan.items[0].id, quantity: 2 }] }).expect(200);
    await user.get(`/insights/${plan.id}`).expect(200);
    expect(generateJson).toHaveBeenCalledTimes(2);
  });

  it("report a failure without its details, and try again next time", async () => {
    const { body: plan } = await user.post("/plans").send({ name: "Fails", items: [{ foodId: rice, mealType: "Dinner", quantity: 1, unit: "bowl" }] }).expect(201);
    generateJson.mockRejectedValueOnce(new Error("key sk-secret rejected"));
    const failed = await user.get(`/insights/${plan.id}`).expect(502);
    expect(failed.body.error).not.toContain("secret");
    generateJson.mockResolvedValue(INSIGHTS);
    await user.get(`/insights/${plan.id}`).expect(200);
  });
});
