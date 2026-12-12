// PLAN.md Phase 2: user B gets 404 on every one of user A's plans, sessions, logs and insights.
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { app, pool, signUp } from "./helpers/app.js";

vi.mock("../src/services/nutritionService.js", () => ({
  fetchNutritionData: async () => ({ calories: 100, protein: 4, carbs: 15, fat: 2 }),
}));
vi.mock("../src/services/geminiService.js", () => ({ getDietInsights: async () => "{}" }));

const DATE = "2026-01-05";

let alice, bob, planId, itemId, sessionId, exerciseId;
let bobPlanId, bobItemId, bobSessionId;

const workout = (name, exercise = {}) => ({
  workoutName: name,
  selectedDays: ["Monday"],
  selectedMuscles: { Monday: ["chest"] },
  workoutList: {
    Monday: [{ name: "bench press", id: "0025", part: "chest", target: "pectorals", reps: [8, 8], ...exercise }],
  },
});

const logs = (session_id, exercise) => ({
  session_id,
  date: DATE,
  dayName: "Monday",
  logs: { chest: { [exercise]: { 1: { weight: "1", reps: "1" } } } },
});

async function makePlan(user, name) {
  await user.post("/addfood").send({ food: "poha", time: "Breakfast", quantity: "1", unit: "g" }).expect(200);
  await user.post("/addMeal").send({ planName: name }).expect(200);
  const plan = (await user.get("/plans").expect(200)).body.at(-1);
  const { items } = (await user.get(`/getplan/${plan.meal_id}`).expect(200)).body;
  return [plan.meal_id, items[0].id];
}

async function makeWorkout(user, name) {
  await user.post("/addworkout").send(workout(name)).expect(200);
  const session = (await user.get("/getworkouts").expect(200)).body.at(-1);
  const { workoutList } = (await user.get(`/getworkoutsession/${session.session_id}`).expect(200)).body;
  return [session.session_id, workoutList.Monday[0].exerciseId];
}

beforeAll(async () => {
  alice = await signUp("alice");
  bob = await signUp("bob");
  [planId, itemId] = await makePlan(alice, "Alice's plan");
  [bobPlanId, bobItemId] = await makePlan(bob, "Bob's plan");
  [sessionId, exerciseId] = await makeWorkout(alice, "Alice's workout");
  [bobSessionId] = await makeWorkout(bob, "Bob's workout");
  await alice.post("/saveworkoutlogs").send(logs(sessionId, exerciseId)).expect(200);
});

afterAll(() => pool.end());

// Everything that belongs to Alice, to show that nothing Bob tried changed it.
async function aliceData() {
  const tables = {
    meal_plans: "id",
    sessions: "session_id",
    exercises: "exercise_id",
    exercise_sets: "reps_id",
    workout_logs: "id",
  };
  const data = {};
  for (const [table, order] of Object.entries(tables)) {
    const { rows } = await pool.query(
      `SELECT t.* FROM ${table} t JOIN users u ON u.id = t.user_id WHERE u.username = 'alice' ORDER BY t.${order}`
    );
    data[table] = rows;
  }
  data.meal_items = (await pool.query("SELECT * FROM meal_items WHERE plan_id = $1 ORDER BY id", [planId])).rows;
  return data;
}

describe("another user's records", () => {
  let before;
  beforeAll(async () => {
    before = await aliceData();
  });
  afterAll(async () => {
    expect(await aliceData()).toEqual(before);
  });

  const food = { food: "samosa", time: "Lunch", quantity: 1, unit: "g" };

  it.each([
    ["read a plan", () => bob.get(`/getplan/${planId}`)],
    ["rename a plan", () => bob.post("/addMeal").send({ selectedPlanId: planId, planName: "mine now" })],
    ["delete a plan", () => bob.delete("/deleteplan").send({ index: planId })],
    ["add food to a plan", () => bob.post("/addfood").send({ ...food, index: planId })],
    ["change a food in a plan", () => bob.post("/addfood").send({ ...food, index: planId, qtychange: itemId })],
    [
      "change a food through their own plan",
      () => bob.post("/addfood").send({ ...food, index: bobPlanId, qtychange: itemId }),
    ],
    ["delete a food from a plan", () => bob.delete("/deletefood").send({ id: itemId, index: planId })],
    ["delete a food through their own plan", () => bob.delete("/deletefood").send({ id: itemId, index: bobPlanId })],
    ["delete a food by ID alone", () => bob.delete("/deletefood").send({ id: itemId })],
    ["read insights", () => bob.get(`/getinsights/${planId}`)],
    ["read a session and its logs", () => bob.get(`/getworkoutsession/${sessionId}?day=Monday&date=${DATE}`)],
    ["update a session", () => bob.put(`/updateworkout/${sessionId}`).send(workout("mine now"))],
    ["delete a session", () => bob.delete(`/deletesession/${sessionId}`)],
    ["write logs into a session", () => bob.post("/saveworkoutlogs").send(logs(sessionId, exerciseId))],
    [
      "log an exercise through their own session",
      () => bob.post("/saveworkoutlogs").send(logs(bobSessionId, exerciseId)),
    ],
  ])("cannot %s", async (name, attempt) => {
    await attempt().expect(404);
  });

  it("cannot take over an exercise by naming its ID in their own workout", async () => {
    await bob.put(`/updateworkout/${bobSessionId}`).send(workout("Bob's workout", { exerciseId })).expect(200);
    const { rows } = await pool.query("SELECT session_id, archived_at FROM exercises WHERE exercise_id = $1", [
      exerciseId,
    ]);
    expect(rows[0]).toEqual({ session_id: sessionId, archived_at: null });
  });

  it("does not appear in lists", async () => {
    const plans = (await bob.get("/plans").expect(200)).body;
    expect(plans.map((p) => p.meal_id)).toEqual([bobPlanId]);
    const sessions = (await bob.get("/getworkouts").expect(200)).body;
    expect(sessions.map((s) => s.session_id)).toEqual([bobSessionId]);
  });
});

// The same requests work for the owner, so the 404s above are not just broken routes.
describe("the owner", () => {
  it("can read, change and delete their own records", async () => {
    const food = { food: "poha", unit: "g", index: planId };
    await alice.get(`/getinsights/${planId}`).expect(200);
    await alice.post("/addfood").send({ ...food, time: "Lunch", quantity: 2 }).expect(200);
    await alice.post("/addfood").send({ ...food, time: "Breakfast", quantity: 3, qtychange: itemId }).expect(200);
    await alice.delete("/deletefood").send({ id: itemId, index: planId }).expect(200);
    await alice.post("/addMeal").send({ selectedPlanId: planId, planName: "Renamed" }).expect(200);
    await alice.put(`/updateworkout/${sessionId}`).send(workout("Renamed", { exerciseId })).expect(200);
    const res = await alice.get(`/getworkoutsession/${sessionId}?day=Monday&date=${DATE}`).expect(200);
    expect(res.body.workoutListFiltered[0].mergedSets[0]).toMatchObject({ weight: 1, reps: 1 });
    await alice.delete(`/deletesession/${sessionId}`).expect(200);
    await alice.delete("/deleteplan").send({ index: planId }).expect(200);
    await bob.delete("/deletefood").send({ id: bobItemId, index: bobPlanId }).expect(200);
  });

  it("needs to be signed in", async () => {
    await request(app).get(`/api/getplan/${bobPlanId}`).expect(401);
  });
});
