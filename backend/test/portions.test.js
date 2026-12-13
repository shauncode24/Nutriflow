// PLAN.md Phase 5: my katori.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { addTestFood, pool, signUp } from "./helpers/app.js";

let owner, other, sambar, roti;
beforeAll(async () => {
  [owner, other] = [await signUp("katori-owner"), await signUp("katori-other")];
  sambar = await addTestFood("Katori sambar", {
    kcal: 100,
    unit: "bowl",
    grams: 200,
  });
  roti = await addTestFood("Katori roti", {
    kcal: 300,
    unit: "chapati",
    grams: 40,
  });
});
afterAll(() => pool.end());

const search = async (user) => (await user.get("/foods/search?q=katori").expect(200)).body;
const servings = async (user) =>
  Object.fromEntries((await search(user)).map((f) => [f.id, [f.servingGrams, f.serving.calories]]));

describe("my katori", () => {
  it("resizes bowls and rotis for that person only", async () => {
    await owner.put("/portions").send({ bowlGrams: 150, rotiGrams: 50 }).expect(200);
    expect(await servings(owner)).toEqual({
      [sambar]: [150, 150],
      [roti]: [50, 150],
    });
    expect(await servings(other)).toEqual({
      [sambar]: [200, 200],
      [roti]: [40, 120],
    });
    expect((await other.get("/portions").expect(200)).body).toEqual({
      bowlGrams: null,
      rotiGrams: null,
    });

    const items = [{ foodId: sambar, mealType: "Lunch", quantity: 1, unit: "bowl" }];
    const plan = (await owner.post("/plans").send({ name: "p", items }).expect(201)).body;
    expect(plan.calories).toBe(150);

    // A saved plan keeps its figures when the size changes.
    await owner.put("/portions").send({ bowlGrams: 300, rotiGrams: null }).expect(200);
    expect((await owner.get(`/plans/${plan.id}`)).body.calories).toBe(150);
    expect(await servings(owner)).toEqual({
      [sambar]: [300, 300],
      [roti]: [40, 120],
    });
  });

  it.each([{ bowlGrams: 5, rotiGrams: null }, { bowlGrams: null, rotiGrams: 500 }, { bowlGrams: 150 }])(
    "refuses %o",
    async (body) => {
      await owner.put("/portions").send(body).expect(400);
    },
  );
});
