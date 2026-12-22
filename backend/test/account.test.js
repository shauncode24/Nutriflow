// Sessions, usernames, passwords, account removal and keeping workout history.
import request from "supertest";
import { afterAll, describe, expect, it } from "vitest";
import { app, pool, signUp, PASSWORD } from "./helpers/app.js";

afterAll(() => pool.end());

const post = (path, body) => request(app).post(`/api${path}`).send(body);

describe("sign-out", () => {
  it("ends the session on the server, so a copied cookie stops working", async () => {
    const user = await signUp("copied");
    await user.get("/auth/me").expect(200);
    await user.post("/auth/logout").expect(200);
    await user.get("/auth/me").expect(401);
    await post("/login", { username: "copied", pass: PASSWORD }).expect(200);
  });
});

describe("usernames", () => {
  it("ignore letter case", async () => {
    await signUp("CaseName");
    await post("/register", { username: "casename", pass: PASSWORD }).expect(409);
    const res = await post("/login", { username: "CASENAME", pass: PASSWORD }).expect(200);
    expect(res.body).toEqual({ name: "CaseName" });
  });
});

describe("password change", () => {
  it("needs the current password and signs out other sessions", async () => {
    const user = await signUp("changer");
    const newPass = "a-new-password";
    await user.put("/auth/password").send({ pass: "wrong", newPass }).expect(400);
    await user.put("/auth/password").send({ pass: PASSWORD, newPass: "short" }).expect(400);

    const res = await user.put("/auth/password").send({ pass: PASSWORD, newPass }).expect(200);
    const cookie = res.headers["set-cookie"][0].split(";")[0];
    await user.get("/auth/me").expect(401);
    await request(app).get("/api/auth/me").set("Cookie", cookie).expect(200);
    await post("/login", { username: "changer", pass: PASSWORD }).expect(401);
    await post("/login", { username: "changer", pass: newPass }).expect(200);
  });
});

const plan = {
  workoutName: "Legs",
  selectedDays: ["Monday"],
  selectedMuscles: { Monday: ["legs"] },
  workoutList: { Monday: [{ name: "squat for history", part: "legs", target: "quads", reps: [5] }] },
};

async function logWorkout(user) {
  await user.post("/addworkout").send(plan).expect(200);
  const [{ session_id: id }] = (await user.get("/getworkouts").expect(200)).body;
  const opened = await user.get(`/getworkoutsession/${id}?day=Monday`).expect(200);
  const [{ id: exerciseId }] = opened.body.workoutListFiltered;
  const logs = { legs: { [exerciseId]: { 1: { weight: 80, reps: 5 } } } };
  await user.post("/saveworkoutlogs").send({ session_id: id, date: "2026-01-05", dayName: "Monday", logs }).expect(200);
  return { id, logs };
}

describe("deleting a workout", () => {
  it("hides it and keeps its records", async () => {
    const user = await signUp("historian");
    const { id, logs } = await logWorkout(user);
    await user.delete(`/deletesession/${id}`).expect(200);

    expect((await user.get("/getworkouts").expect(200)).body).toEqual([]);
    await user.get(`/getworkoutsession/${id}`).expect(404);
    await user.put(`/updateworkout/${id}`).send(plan).expect(404);
    await user.post("/saveworkoutlogs").send({ session_id: id, date: "2026-01-06", dayName: "Monday", logs }).expect(404);
    await user.delete(`/deletesession/${id}`).expect(404);

    const { body } = await user.get("/progress?to=2026-01-31").expect(200);
    expect(body.records).toMatchObject([{ exercise: "squat for history", weight: 80 }]);
    expect(body.volume).toHaveLength(1);
  });
});

describe("account deletion", () => {
  it("needs the password and removes the user's data only", async () => {
    const leaver = await signUp("leaver");
    const stayer = await signUp("stayer");
    await logWorkout(leaver);
    await logWorkout(stayer);
    const food = { name: "Leaver ladoo", basis: "serving", calories: 100, proteins: 2, carbs: 10, fats: 5, servingUnit: "piece" };
    const { body } = await leaver.post("/foods/custom").send(food).expect(201);
    const items = [{ foodId: body.id, quantity: 1, unit: "piece" }];
    await leaver.post("/saved-meals").send({ name: "Mine", items }).expect(201);
    await leaver.post("/plans").send({ name: "Mine", items: [{ ...items[0], mealType: "Snack" }] }).expect(201);

    await leaver.delete("/auth/account").send({ pass: "wrong" }).expect(400);
    await leaver.delete("/auth/account").send({ pass: PASSWORD }).expect(200);
    await leaver.get("/auth/me").expect(401);
    await post("/login", { username: "leaver", pass: PASSWORD }).expect(401);
    expect((await pool.query("SELECT 1 FROM foods WHERE name = 'Leaver ladoo'")).rowCount).toBe(0);
    expect((await stayer.get("/getworkouts").expect(200)).body).toHaveLength(1);
  });
});
