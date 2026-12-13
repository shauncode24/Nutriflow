// PLAN.md Phase 5: saved meals.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { addTestFood, pool, signUp } from "./helpers/app.js";

let owner, other, banana, mine;
beforeAll(async () => {
  [owner, other] = [await signUp("meals-owner"), await signUp("meals-other")];
  banana = await addTestFood("Saved banana", { unit: "piece", grams: 100 });
  const custom = {
    name: "My whey",
    basis: "serving",
    calories: 120,
    proteins: 24,
    carbs: 3,
    fats: 1,
  };
  mine = (
    await owner
      .post("/foods/custom")
      .send({ ...custom, servingUnit: "scoop" })
      .expect(201)
  ).body.id;
});
afterAll(() => pool.end());

const items = () => [
  { foodId: banana, quantity: 2, unit: "piece" },
  { foodId: mine, quantity: 1, unit: "scoop" },
];

describe("saved meals", () => {
  it("can be created, changed and deleted by their owner only", async () => {
    const { body } = await owner.post("/saved-meals").send({ name: "Milkshake", items: items() }).expect(201);
    expect(body).toMatchObject({ name: "Milkshake", calories: 320 });

    expect((await other.get("/saved-meals").expect(200)).body).toEqual([]);
    const change = { name: "Theirs", items: [items()[0]] };
    await other.put(`/saved-meals/${body.id}`).send(change).expect(404);
    await other.delete(`/saved-meals/${body.id}`).expect(404);
    expect((await owner.get("/saved-meals").expect(200)).body[0]).toEqual(body);

    const updated = await owner.put(`/saved-meals/${body.id}`).send(change).expect(200);
    expect(updated.body.items).toHaveLength(1);
    await owner.delete(`/saved-meals/${body.id}`).expect(200);
  });

  it("cannot hold another person's food", async () => {
    await other.post("/saved-meals").send({ name: "Sneaky", items: items() }).expect(404);
    expect((await other.get("/saved-meals").expect(200)).body).toEqual([]);
  });

  it.each([
    ["no name", { name: "", items: [{ foodId: 1, quantity: 1, unit: "piece" }] }],
    ["no foods", { name: "Empty", items: [] }],
    ["a zero quantity", { name: "Zero", items: [{ foodId: 1, quantity: 0, unit: "piece" }] }],
  ])("are refused with %s", async (name, body) => {
    await owner.post("/saved-meals").send(body).expect(400);
  });

  it("are refused with a unit the food does not have, and nothing is saved", async () => {
    const body = {
      name: "Cups",
      items: [{ foodId: banana, quantity: 1, unit: "cup" }],
    };
    await owner.post("/saved-meals").send(body).expect(400);
    expect((await owner.get("/saved-meals").expect(200)).body).toEqual([]);
  });
});
