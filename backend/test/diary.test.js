// PLAN.md Phase 5: the food diary.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { addTestFood, pool, signUp } from "./helpers/app.js";

const DATE = "2026-03-10";
let owner, other, dal, planId, mealId, entryId;

beforeAll(async () => {
  [owner, other] = [await signUp("diary-owner"), await signUp("diary-other")];
  dal = await addTestFood("Diary dal", { kcal: 100 });
  const item = { foodId: dal, quantity: 1, unit: "bowl" };
  planId = (await owner.post("/plans").send({ name: "p", items: [{ ...item, mealType: "Lunch" }] })).body.id;
  mealId = (await owner.post("/saved-meals").send({ name: "m", items: [item] })).body.id;
});
afterAll(() => pool.end());

const day = async (user) => (await user.get(`/diary?date=${DATE}`).expect(200)).body;
const item = (extra) => ({
  foodId: dal,
  mealType: "Dinner",
  quantity: 1,
  unit: "bowl",
  ...extra,
});

describe("the diary", () => {
  it("logs foods, plans and saved meals, and keeps its own figures", async () => {
    const added = await owner
      .post("/diary")
      .send({ date: DATE, items: [item()] })
      .expect(201);
    entryId = added.body.entries[0].id;
    await owner.post("/diary/from-plan").send({ date: DATE, planId }).expect(201);
    await owner.post("/diary/from-saved-meal").send({ date: DATE, savedMealId: mealId, mealType: "Snack" }).expect(201);

    await pool.query("UPDATE foods SET serving_kcal = 999 WHERE id = $1", [dal]);
    const today = await day(owner);
    expect(today.entries.map((e) => e.mealType)).toEqual(["Dinner", "Lunch", "Snack"]);
    expect(today.totals.calories).toBe(450);
    expect(today.date).toBe(DATE);

    // Changing the quantity scales the saved figures, not the corrected food.
    await owner
      .put(`/diary/${entryId}`)
      .send(item({ quantity: 2 }))
      .expect(200);
    expect((await day(owner)).entries[0].calories).toBe(300);
    await pool.query("UPDATE foods SET serving_kcal = 150 WHERE id = $1", [dal]);
  });

  it("is private", async () => {
    const before = await day(owner);
    expect((await day(other)).entries).toEqual([]);
    await other.put(`/diary/${entryId}`).send(item()).expect(404);
    await other.delete(`/diary/${entryId}`).expect(404);
    await other.post("/diary/from-plan").send({ date: DATE, planId }).expect(404);
    await other.post("/diary/from-saved-meal").send({ date: DATE, savedMealId: mealId, mealType: "Snack" }).expect(404);
    expect(await day(owner)).toEqual(before);
  });

  it("refuses bad input", async () => {
    for (const body of [
      { date: "2026-02-30", items: [item()] },
      { date: DATE, items: [] },
      { date: DATE, items: [item({ mealType: "Brunch" })] },
      { date: DATE, items: [item({ quantity: -1 })] },
      { date: DATE, items: [item({ unit: "cup" })] },
    ]) {
      await owner.post("/diary").send(body).expect(400);
    }
    await owner.get("/diary?date=today").expect(400);
    await owner
      .post("/diary")
      .send({ date: DATE, items: [item({ foodId: 999999 })] })
      .expect(404);
    await owner.post("/diary/from-plan").send({ date: DATE, planId, mealType: "Breakfast" }).expect(400);
  });

  it("lets the owner delete an entry", async () => {
    await owner.delete(`/diary/${entryId}`).expect(200);
    expect((await day(owner)).entries).toHaveLength(2);
  });
});
