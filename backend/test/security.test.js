import jwt from "jsonwebtoken";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { app, pool, signUp, PASSWORD } from "./helpers/app.js";

const exercises = vi.hoisted(() => vi.fn(async () => []));
vi.mock("../src/services/exerciseService.js", () => ({ fetchExercisesByMuscle: exercises }));

let carol;
beforeAll(async () => {
  carol = await signUp("carol");
});
afterAll(() => pool.end());

const post = (path, body) => request(app).post(`/api${path}`).send(body);

describe("sign-in", () => {
  it("sets a seven-day httpOnly, Secure, SameSite=Lax cookie and returns no token", async () => {
    const res = await post("/login", { username: "carol", pass: PASSWORD }).expect(200);
    const [cookie] = res.headers["set-cookie"];
    for (const part of ["HttpOnly", "Secure", "SameSite=Lax", "Max-Age=604800"]) expect(cookie).toContain(part);
    expect(res.body).toEqual({ name: "carol" });
  });

  it("reports who is signed in, and signs out", async () => {
    expect((await carol.get("/auth/me").expect(200)).body).toMatchObject({ name: "carol" });
    const res = await request(app).post("/api/auth/logout").expect(200);
    expect(res.headers["set-cookie"][0]).toContain("nf_session=;");
    await request(app).get("/api/auth/me").expect(401);
  });

  it("rejects a forged cookie and the old Authorization header", async () => {
    const forged = jwt.sign({ sub: "1" }, "some-other-secret");
    await request(app).get("/api/plans").set("Cookie", `nf_session=${forged}`).expect(401);
    const token = carol.cookie.split("=")[1];
    await request(app).get("/api/plans").set("Authorization", `Bearer ${token}`).expect(401);
  });

  it("gives the same message for a wrong password and an unknown username", async () => {
    const wrong = await post("/login", { username: "carol", pass: "not-it-at-all" }).expect(401);
    const unknown = await post("/login", { username: "nobody", pass: "not-it-at-all" }).expect(401);
    expect(wrong.body).toEqual({ error: "Wrong username or password." });
    expect(unknown.body).toEqual(wrong.body);
  });
});

describe("registration", () => {
  it("needs a password of at least 8 characters", async () => {
    const res = await post("/register", { username: "dave", pass: "seven77" }).expect(400);
    expect(res.body.error).toContain("at least 8 characters");
  });

  it("says when a username is taken", async () => {
    const res = await post("/register", { username: "carol", pass: PASSWORD }).expect(409);
    expect(res.body).toEqual({ error: "That username is already taken." });
  });
});

describe("input checks", () => {
  it("rejects bad IDs, bodies and values with 400", async () => {
    await carol.get("/plans/abc").expect(400);
    await carol.get("/plans/99999999999").expect(400);
    await carol.get("/getworkoutsession/1%20OR%201").expect(400);
    await carol.get("/getworkoutsession/1?date=2026-02-30").expect(400);
    await carol.post("/addworkout").send({ workoutName: "x", selectedDays: ["Someday"] }).expect(400);
    await carol.post("/plans").send({ name: "x", items: [{ foodId: 1, mealType: "Brunch", quantity: -1, unit: "g" }] }).expect(400);
    await carol.post("/plans").type("form").send("name=x").expect(400);
  });

  it("only asks ExerciseDB for known muscles, and only when signed in", async () => {
    await request(app).get("/api/getexercise?muscle=chest").expect(401);
    await carol.get("/getexercise?muscle=..%2Fstatus").expect(400);
    await carol.get("/getexercise?muscle=chest&muscle=back").expect(400);
    expect(exercises).not.toHaveBeenCalled();
    await carol.get("/getexercise?muscle=upper%20arms").expect(200);
    expect(exercises).toHaveBeenCalledWith("upper arms");
  });
});

describe("hardening", () => {
  it("sends security headers and allows only the app's origin", async () => {
    const res = await request(app).get("/api/plans").set("Origin", "https://evil.example");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-powered-by"]).toBeUndefined();
    expect(res.headers["access-control-allow-origin"]).toBe("http://localhost:3000");
  });

  it("limits the request size", async () => {
    await post("/login", { username: "a".repeat(200_000), pass: "x" }).expect(413);
  });

  it("hides internal errors", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    exercises.mockRejectedValueOnce(new Error("secret internal detail"));
    const res = await carol.get("/getexercise?muscle=chest").expect(500);
    expect(res.body).toEqual({ error: "Something went wrong." });
    log.mockRestore();
  });

  // Last, because it uses up this file's sign-in allowance.
  it("limits repeated failed sign-ins", async () => {
    let status;
    for (let i = 0; i < 12 && status !== 429; i++) {
      status = (await post("/login", { username: "carol", pass: "wrong-guess" })).status;
    }
    expect(status).toBe(429);
  });
});
