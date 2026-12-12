// PLAN.md Phase 3: editing a workout keeps what was logged, and the exercise list is cached.
import axios from "axios";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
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
  it("is fetched once, then served from the database", async () => {
    const get = vi.spyOn(axios, "get").mockRejectedValueOnce(new Error("slow")).mockResolvedValue({ data: [{ id: "1" }] });
    for (let i = 0; i < 2; i++) {
      expect((await user.get("/getexercise?muscle=chest").expect(200)).body).toEqual([{ id: "1" }]);
    }
    expect(get).toHaveBeenCalledTimes(2);

    get.mockRejectedValue(new Error("down"));
    await pool.query("UPDATE exercise_cache SET fetched_at = now() - interval '30 days'");
    await user.get("/getexercise?muscle=chest").expect(200);
    await user.get("/getexercise?muscle=back").expect(502);
    get.mockRestore();
  });
});
