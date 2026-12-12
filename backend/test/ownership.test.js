// PLAN.md Phase 2: user B gets 404 on every one of user A's plans, sessions, logs and insights.
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { addTestFood, app, pool, signUp } from "./helpers/app.js";

vi.mock("../src/services/geminiClient.js", async () => ({
  generateJson: async () => (await import("./helpers/answers.js")).INSIGHTS,
}));

const DATE = "2026-01-05";

let alice, bob, foodId, planId, itemId, sessionId, exerciseId;
let bobPlanId, bobSessionId;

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

const item = (extra) => ({ foodId, mealType: "Breakfast", quantity: 1, unit: "bowl", ...extra });

async function makePlan(user, name) {
  const { body } = await user.post("/plans").send({ name, items: [item()] }).expect(201);
  return [body.id, body.items[0].id];
}

async function makeWorkout(user, name) {
  await user.post("/addworkout").send(workout(name)).expect(200);
  const session = (await user.get("/getworkouts").expect(200)).body.at(-1);
  const { workoutList } = (await user.get(`/getworkoutsession/${session.session_id}`).expect(200)).body;
  return [session.session_id, workoutList.Monday[0].exerciseId];
}

beforeAll(async () => {
  foodId = await addTestFood("Poha");
  alice = await signUp("alice");
  bob = await signUp("bob");
  [planId, itemId] = await makePlan(alice, "Alice's plan");
  [bobPlanId] = await makePlan(bob, "Bob's plan");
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

  const changed = (items) => ({ name: "mine now", items });

  it.each([
    ["read a plan", () => bob.get(`/plans/${planId}`)],
    ["change a plan", () => bob.put(`/plans/${planId}`).send(changed([item()]))],
    ["delete a plan", () => bob.delete(`/plans/${planId}`)],
    [
      "change a food through their own plan",
      () => bob.put(`/plans/${bobPlanId}`).send(changed([item({ id: itemId, quantity: 9 })])),
    ],
    ["create a plan from another user's item", () => bob.post("/plans").send(changed([item({ id: itemId })]))],
    ["read insights", () => bob.get(`/insights/${planId}`)],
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
    expect(plans.map((p) => p.id)).toEqual([bobPlanId]);
    const sessions = (await bob.get("/getworkouts").expect(200)).body;
    expect(sessions.map((s) => s.session_id)).toEqual([bobSessionId]);
  });
});

// The same requests work for the owner, so the 404s above are not just broken routes.
describe("the owner", () => {
  it("can read, change and delete their own records", async () => {
    await alice.get(`/insights/${planId}`).expect(200);
    await alice.put(`/plans/${planId}`).send({ name: "Renamed", items: [item({ id: itemId, quantity: 3 })] }).expect(200);
    await alice.put(`/updateworkout/${sessionId}`).send(workout("Renamed", { exerciseId })).expect(200);
    const res = await alice.get(`/getworkoutsession/${sessionId}?day=Monday&date=${DATE}`).expect(200);
    expect(res.body.workoutListFiltered[0].mergedSets[0]).toMatchObject({ weight: 1, reps: 1 });
    await alice.delete(`/deletesession/${sessionId}`).expect(200);
    await alice.delete(`/plans/${planId}`).expect(200);
  });

  it("needs to be signed in", async () => {
    await request(app).get(`/api/plans/${bobPlanId}`).expect(401);
  });
});
