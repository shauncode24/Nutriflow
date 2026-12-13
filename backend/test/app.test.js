import request from "supertest";
import { describe, expect, it } from "vitest";

// Placeholder values so the app can load without a real .env. Nothing here reaches a database.
process.env.DATABASE_URL ||= "postgres://user:pass@localhost:5432/test";
process.env.JWT_SECRET ||= "test-secret";
const { default: app } = await import("../src/app.js");

describe("API wiring", () => {
  it("serves routes under /api", async () => {
    await request(app).post("/api/auth/logout").expect(200);
    await request(app).post("/auth/logout").expect(404);
  });

  it("says which field was wrong", async () => {
    const res = await request(app).post("/api/register").send({ username: "asha", pass: "short" }).expect(400);
    expect(res.body).toEqual({ error: "pass: Password must be at least 8 characters.", field: "pass" });
  });

  it("rejects protected routes without a token", async () => {
    for (const path of ["/api/plans", "/api/getworkouts", "/api/auth/me"]) {
      await request(app).get(path).expect(401);
    }
  });
});
