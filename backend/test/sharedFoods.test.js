// One person cannot change what everyone else finds.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { addTestFood, pool, signUp } from "./helpers/app.js";
import { MOMOS } from "./helpers/answers.js";
import { generateJson } from "../src/services/geminiClient.js";

vi.mock("../src/services/geminiClient.js", () => ({ generateJson: vi.fn() }));

let first, second, third;
beforeAll(async () => {
  [first, second, third] = [await signUp("shared-1"), await signUp("shared-2"), await signUp("shared-3")];
});
afterAll(() => pool.end());

const found = async (user, text) =>
  (await user.get(`/foods/search?q=${encodeURIComponent(text)}`).expect(200)).body.map((food) => food.id);

describe("reports", () => {
  it("hide a food from the reporter at once, and from everyone after three people", async () => {
    const id = await addTestFood("Jalebi swirl", { estimated: true });
    await first.post(`/foods/${id}/report`).expect(200);
    await first.post(`/foods/${id}/report`).expect(200);
    expect(await found(first, "jalebi swirl")).not.toContain(id);
    expect(await found(second, "jalebi swirl")).toContain(id);

    await second.post(`/foods/${id}/report`).expect(200);
    expect(await found(third, "jalebi swirl")).toContain(id);
    await third.post(`/foods/${id}/report`).expect(200);
    const fourth = await signUp("shared-4");
    expect(await found(fourth, "jalebi swirl")).not.toContain(id);
  });
});

describe("typed wording", () => {
  it("belongs to its author until a second person uses it", async () => {
    const id = await addTestFood("Kadhi bowlful");
    generateJson.mockResolvedValue({ ...MOMOS, name: "Kadhi bowlful", aliases: [] });
    const text = "quokka pudding";
    const resolve = (user) => user.post("/foods/resolve").send({ text }).expect(200);

    expect((await resolve(first)).body.id).toBe(id);
    expect(await found(first, text)).toContain(id);
    expect(await found(second, text)).not.toContain(id);

    await resolve(second);
    expect(await found(third, text)).toContain(id);
  });
});
