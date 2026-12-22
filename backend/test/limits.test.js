// Caps, the write allowance, and a workout that loads in a fixed number of queries.
import { afterAll, describe, expect, it, vi } from "vitest";
import { addTestFood, pool, signUp } from "./helpers/app.js";

afterAll(() => pool.end());

const workout = (names) => ({
  workoutName: "W",
  selectedDays: ["Monday"],
  selectedMuscles: { Monday: ["chest"] },
  workoutList: { Monday: names.map((name) => ({ name, part: "chest", target: "chest", reps: [8] })) },
});

describe("loading a workout", () => {
  it("takes the same number of queries for one exercise as for five", async () => {
    const user = await signUp("queries");
    await user.post("/addworkout").send(workout(["a"])).expect(200);
    await user.post("/addworkout").send(workout(["a", "b", "c", "d", "e"])).expect(200);
    const list = (await user.get("/getworkouts").expect(200)).body;

    const spy = vi.spyOn(pool, "query");
    const queries = [];
    for (const { session_id: id } of list) {
      spy.mockClear();
      await user.get(`/getworkoutsession/${id}?day=Monday`).expect(200);
      queries.push(spy.mock.calls.length);
    }
    spy.mockRestore();
    expect(queries[1]).toBe(queries[0]);
  });
});

describe("caps", () => {
  it("stops at 100 plans and 100 workouts", async () => {
    const user = await signUp("hoarder");
    const foodId = await addTestFood("Capped dal");
    const mine = "SELECT id, 'x' FROM users, generate_series(1, 100) WHERE username = 'hoarder'";
    await pool.query(`INSERT INTO meal_plans (user_id, plan_name) ${mine}`);
    await pool.query(`INSERT INTO sessions (user_id, session_name) ${mine}`);

    const item = { foodId, mealType: "Lunch", quantity: 1, unit: "bowl" };
    const plan = await user.post("/plans").send({ name: "One more", items: [item] }).expect(400);
    expect(plan.body.error).toContain("100 plans");
    const added = await user.post("/addworkout").send(workout(["a"])).expect(400);
    expect(added.body.error).toContain("100 workouts");
  });
});

describe("writes", () => {
  it("are limited to 60 a minute for each person, and reads are not", async () => {
    const user = await signUp("writer");
    const save = () => user.put("/portions").send({ bowlGrams: 200, rotiGrams: null });
    for (let i = 0; i < 60; i++) await save().expect(200);
    await save().expect(429);
    await user.get("/portions").expect(200);
    await (await signUp("writer-2")).put("/portions").send({ bowlGrams: 200, rotiGrams: null }).expect(200);
  });
});
