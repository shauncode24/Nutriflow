// Loads the app against the temporary test database.
import request from "supertest";
import { inject } from "vitest";

const url = inject("testDatabaseUrl");
if (!url) {
  throw new Error("These tests need a Postgres server: set TEST_DATABASE_URL (or LOCAL_DATABASE_URL) in .env.");
}
process.env.DATABASE_URL = url;
process.env.JWT_SECRET = "test-secret-that-is-long-enough-to-sign-with";
process.env.APP_ORIGIN = "http://localhost:3000";

export const { default: app } = await import("../../src/app.js");
export const { default: pool } = await import("../../src/config/db.js");

export const PASSWORD = "correct-horse";

// The session cookie is Secure, so it is passed by hand over the plain-HTTP test server.
export async function signUp(username) {
  await request(app).post("/api/register").send({ username, pass: PASSWORD }).expect(201);
  const res = await request(app).post("/api/login").send({ username, pass: PASSWORD }).expect(200);
  const cookie = res.headers["set-cookie"][0].split(";")[0];
  const call = (method) => (path) => request(app)[method](`/api${path}`).set("Cookie", cookie);
  return { cookie, get: call("get"), post: call("post"), put: call("put"), delete: call("delete") };
}
