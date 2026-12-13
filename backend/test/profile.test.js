// PLAN.md Phase 5: profile and targets.
import request from "supertest";
import { afterAll, describe, expect, it } from "vitest";
import { app, pool, signUp } from "./helpers/app.js";
import { targetsFor } from "../src/services/targets.js";

const PROFILE = {
  sex: "male",
  age: 30,
  heightCm: 175,
  weightKg: 70,
  activity: "moderate",
  goal: "maintain",
};
afterAll(() => pool.end());

describe("targets", () => {
  it("follow Mifflin–St Jeor", () => {
    // BMR = 10*70 + 6.25*175 - 5*30 + 5 = 1648.75
    expect(targetsFor(PROFILE)).toEqual({
      calories: 2556,
      proteins: 84,
      fats: 77,
      carbs: 382,
      fibre: 36,
      iron: 19,
    });
  });

  it("do not go below a safe floor", () => {
    const small = {
      sex: "female",
      age: 80,
      heightCm: 140,
      weightKg: 35,
      activity: "sedentary",
      goal: "lose",
    };
    expect(targetsFor(small).calories).toBe(1200);
  });
});

describe("a profile", () => {
  it("belongs to one person", async () => {
    const [owner, other] = [await signUp("profile-owner"), await signUp("profile-other")];
    expect((await owner.get("/profile").expect(200)).body).toEqual({
      profile: null,
      targets: null,
    });
    const saved = await owner.put("/profile").send(PROFILE).expect(200);
    expect(saved.body).toEqual({
      profile: PROFILE,
      targets: targetsFor(PROFILE),
    });
    expect((await other.get("/profile").expect(200)).body.profile).toBeNull();
    await request(app).get("/api/profile").expect(401);

    for (const bad of [{ age: 12 }, { weightKg: 5 }, { sex: "x" }, { goal: null }, { heightCm: "175" }]) {
      await owner
        .put("/profile")
        .send({ ...PROFILE, ...bad })
        .expect(400);
    }
  });
});
