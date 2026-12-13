// PLAN.md Phase 3: editing a workout keeps what was logged, and exercises come from the catalogue.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { pool, signUp } from "./helpers/app.js";

let user;
beforeAll(async () => {
  user = await signUp("lifter");
});
afterAll(() => pool.end());

const bench = { name: "bench press", id: "0025", part: "chest", target: "pectorals", instructions: ["Lie down."], reps: [8, 8] };
const plan = (exercises, extra) => ({
  workoutName: "Push",
  selectedDays: ["Monday"],
  selectedMuscles: { Monday: ["chest"] },
  workoutList: { Monday: exercises },
  ...extra,
});

const open = async (id, date) => (await user.get(`/getworkoutsession/${id}?day=Monday&date=${date}`).expect(200)).body;

describe("a workout", () => {
  it("keeps instructions and two days of logs through an edit", async () => {
    await user.post("/addworkout").send(plan([bench])).expect(200);
    const [{ session_id: id }] = (await user.get("/getworkouts").expect(200)).body;
    const [saved] = (await open(id, "2026-01-05")).workoutList.Monday;

    for (const [date, weight] of [["2026-01-05", "22.5"], ["2026-01-12", "25"]]) {
      await user
        .post("/saveworkoutlogs")
        .send({ session_id: id, date, dayName: "Monday", logs: { chest: { [saved.id]: { 1: { weight, reps: "8" } } } } })
        .expect(200);
    }

    const fly = { name: "fly", part: "chest", target: "pectorals", reps: [] };
    await user.put(`/updateworkout/${id}`).send(plan([{ ...saved, reps: [10, 10, 10] }, fly])).expect(200);

    const first = await open(id, "2026-01-05");
    expect(first.workoutListFiltered[0]).toMatchObject({ id: saved.id, instructions: ["Lie down."] });
    expect(first.workoutListFiltered[0].mergedSets[0]).toMatchObject({ weight: 22.5, reps: 8 });
    expect(first.workoutListFiltered[1]).toMatchObject({ name: "fly", sets: 0 });
    expect((await open(id, "2026-01-12")).workoutListFiltered[0].mergedSets[0].weight).toBe(25);
  });

  it.each([
    ["no name", plan([bench], { workoutName: "" })],
    ["no days", plan([bench], { selectedDays: [] })],
    ["a day with no body part", plan([bench], { selectedDays: ["Monday", "Tuesday"] })],
    ["a body part with no exercise", plan([bench], { selectedMuscles: { Monday: ["chest", "back"] } })],
  ])("is refused with %s", async (name, body) => {
    const res = await user.post("/addworkout").send(body).expect(400);
    expect(res.body.error).toBeTruthy();
  });
});

describe("the exercise list", () => {
  it("is read from the catalogue, by body part and in name order", async () => {
    await pool.query(
      `INSERT INTO exercise_catalog (name, body_part, target, equipment, difficulty, description, instructions)
       SELECT name, part, 'chest', 'barbell', 'beginner', 'A press.', '["Press."]'
       FROM (VALUES ('incline press', 'chest'), ('Bench press', 'chest'), ('row', 'back')) AS e (name, part)`
    );
    const { body } = await user.get("/getexercise?muscle=chest").expect(200);
    expect(body.map((e) => e.name)).toEqual(["Bench press", "incline press"]);
    expect(body[0]).toMatchObject({ bodyPart: "chest", target: "chest", instructions: ["Press."] });
  });
});
