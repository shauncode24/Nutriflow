// PLAN.md Phase 5: progress over time.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { addTestFood, pool, signUp } from "./helpers/app.js";

const DATE = "2026-04-06";
let owner, other;

beforeAll(async () => {
  [owner, other] = [await signUp("progress-owner"), await signUp("progress-other")];
  const food = await addTestFood("Progress idli");
  const items = [{ foodId: food, mealType: "Lunch", quantity: 2, unit: "bowl" }];
  await owner.post("/diary").send({ date: DATE, items }).expect(201);

  const workout = {
    workoutName: "w",
    selectedDays: ["Monday"],
    selectedMuscles: { Monday: ["chest"] },
    workoutList: {
      Monday: [
        {
          name: "Bench press",
          part: "chest",
          target: "pectorals",
          reps: [8, 8],
        },
      ],
    },
  };
  await owner.post("/addworkout").send(workout).expect(200);
  const [{ session_id }] = (await owner.get("/getworkouts")).body;
  const [{ exerciseId }] = (await owner.get(`/getworkoutsession/${session_id}`)).body.workoutList.Monday;
  const sets = { 1: { weight: 40, reps: 8 }, 2: { weight: 50, reps: 5 } };
  const logs = { chest: { [exerciseId]: sets } };
  await owner.post("/saveworkoutlogs").send({ session_id, date: DATE, dayName: "Monday", logs }).expect(200);
});
afterAll(() => pool.end());

const progress = async (user) => (await user.get(`/progress?to=${DATE}&days=30`).expect(200)).body;

describe("progress", () => {
  it("shows weight, calories, volume and records", async () => {
    await owner.post("/weights").send({ date: "2026-04-01", weightKg: 72 }).expect(201);
    await owner.post("/weights").send({ date: "2026-04-01", weightKg: 71.5 }).expect(201);
    await owner.post("/weights").send({ date: "2025-01-01", weightKg: 80 }).expect(201);
    const body = await progress(owner);
    expect(body.weights).toEqual([expect.objectContaining({ date: "2026-04-01", weight: 71.5 })]);
    expect(body.calories).toEqual([{ date: DATE, calories: 300 }]);
    expect(body.volume).toEqual([{ date: DATE, volume: 570 }]);
    expect(body.records).toEqual([{ exercise: "Bench press", weight: 50, reps: 5, date: DATE }]);
    expect(body.targetCalories).toBeNull();
  });

  it("keeps the profile's weight at the newest one", async () => {
    const profile = {
      sex: "female",
      age: 30,
      heightCm: 160,
      weightKg: 60,
      activity: "light",
      goal: "maintain",
    };
    await owner.put("/profile").send(profile).expect(200);
    await owner.post("/weights").send({ date: "2026-04-05", weightKg: 62 }).expect(201);
    await owner.post("/weights").send({ date: "2026-03-20", weightKg: 90 }).expect(201);
    expect((await owner.get("/profile")).body.profile.weightKg).toBe(62);
  });

  it("is private, and bad input is refused", async () => {
    const [{ id }] = (await progress(owner)).weights;
    const theirs = await progress(other);
    expect(theirs).toEqual({
      weights: [],
      calories: [],
      volume: [],
      records: [],
      targetCalories: null,
    });
    await other.delete(`/weights/${id}`).expect(404);
    await owner.delete(`/weights/${id}`).expect(200);

    await owner.post("/weights").send({ date: DATE, weightKg: 10 }).expect(400);
    await owner.post("/weights").send({ date: "yesterday", weightKg: 70 }).expect(400);
    await owner.get(`/progress?to=${DATE}&days=1000`).expect(400);
  });
});
