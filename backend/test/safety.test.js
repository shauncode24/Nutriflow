// Inputs and settings that used to be accepted, or to crash the request.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { pool, signUp } from "./helpers/app.js";
import { MOMOS } from "./helpers/answers.js";
import { generateJson } from "../src/services/geminiClient.js";

vi.mock("../src/services/geminiClient.js", () => ({ generateJson: vi.fn() }));

let user;
beforeAll(async () => {
  user = await signUp("safety");
});
afterAll(() => pool.end());

describe("settings", () => {
  it("refuses a short JWT_SECRET", () => {
    const env = fileURLToPath(new URL("../src/config/env.js", import.meta.url));
    const run = spawnSync(process.execPath, ["-e", `import(${JSON.stringify(`file://${env.replaceAll("\\", "/")}`)})`], {
      env: { ...process.env, DATABASE_URL: "postgres://unused", JWT_SECRET: "short" },
      encoding: "utf8",
    });
    expect(run.status).toBe(1);
    expect(run.stderr).toContain("at least 32 bytes");
  });
});

describe("dates", () => {
  it("rejects a year the database cannot hold", async () => {
    await user.get("/diary?date=0000-01-01").expect(400);
  });

  it("rejects a weight dated in the future", async () => {
    await user.post("/weights").send({ date: "2099-01-01", weightKg: 60 }).expect(400);
  });
});

describe("workouts", () => {
  const exercise = { name: "press", part: "chest", target: "chest", reps: [8] };
  const body = {
    workoutName: "W",
    selectedDays: ["Monday", "Monday"],
    selectedMuscles: { Monday: ["chest", "chest"] },
    workoutList: { Monday: [exercise] },
  };

  it("saves a repeated day once, and only logs what is planned", async () => {
    await user.post("/addworkout").send(body).expect(200);
    const [{ session_id: id }] = (await user.get("/getworkouts").expect(200)).body;
    const days = await pool.query("SELECT 1 FROM workout_days WHERE session_id = $1", [id]);
    expect(days.rowCount).toBe(1);

    const opened = await user.get(`/getworkoutsession/${id}?day=Monday`).expect(200);
    const [{ id: exerciseId }] = opened.body.workoutListFiltered;
    const log = (dayName, muscle, set) =>
      user.post("/saveworkoutlogs").send({
        session_id: id,
        date: "2026-01-05",
        dayName,
        logs: { [muscle]: { [exerciseId]: { [set]: { weight: 50, reps: 5 } } } },
      });
    await log("Friday", "chest", 1).expect(400);
    await log("Monday", "back", 1).expect(400);
    await log("Monday", "chest", 99).expect(400);
    await log("Monday", "chest", 1).expect(200);
  });
});

describe("a rejected food lookup", () => {
  it("is asked again after a week", async () => {
    const food = { ...MOMOS, name: "Bamboo shoot fry", aliases: [] };
    const resolve = () => user.post("/foods/resolve").send({ text: "bamboo shoot fry" });
    generateJson.mockResolvedValue({ ...food, is_food: false });
    await resolve().expect(404);
    await resolve().expect(404);
    expect(generateJson).toHaveBeenCalledTimes(1);

    await pool.query("UPDATE food_lookups SET created_at = now() - interval '8 days'");
    generateJson.mockResolvedValue(food);
    await resolve().expect(200);
  });
});
