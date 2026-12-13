import { describe, expect, it, vi } from "vitest";
import { toAppError } from "../src/utils/errors";

const failed = (status, data = {}, url = "/plans") => ({
  response: { status, data },
  config: { url },
});

describe("toAppError", () => {
  it.each([
    [{ code: "ECONNABORTED" }, "timeout", true],
    [{ code: "ERR_NETWORK" }, "offline", true],
    [failed(401, { error: "Please sign in." }), "session", false],
    [failed(404, { error: "Plan not found" }), "not_found", false],
    [failed(429, { error: "Too many requests." }), "rate_limit", true],
    [failed(503), "unavailable", true],
    [failed(500, { error: "Something went wrong." }), "server", true],
    [new TypeError("x is not a function"), "server", true],
  ])("sorts %o", (error, kind, retryable) => {
    expect(toAppError(error)).toMatchObject({ kind, retryable });
  });

  it("reports being offline when the browser says so", () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    expect(toAppError({}).kind).toBe("offline");
    vi.restoreAllMocks();
  });

  it("keeps the server's sentence and drops the validator's path", () => {
    const error = failed(400, {
      error: "items.0.quantity: Quantity is too large.",
      field: "items.0.quantity",
    });
    expect(toAppError(error, "Couldn't save")).toEqual({
      kind: "validation",
      title: "Couldn't save",
      message: "Quantity is too large.",
      field: "items.0.quantity",
      retryable: false,
    });
  });

  it.each([
    [
      "bowlGrams",
      "Too big: expected number to be <=600",
      "Bowl size must be 600 or less.",
    ],
    [
      "items.0.unit",
      "Too big: expected string to have <=50 characters",
      "Unit must be 50 characters or fewer.",
    ],
    [
      "iron",
      "Invalid input: expected number, received null",
      "Iron is not valid.",
    ],
  ])("puts %s into plain words", (field, message, expected) => {
    expect(
      toAppError(failed(400, { error: `${field}: ${message}`, field })).message,
    ).toBe(expected);
  });

  it("never shows the server's text for an unknown fault", () => {
    expect(toAppError(failed(500, { error: "stack trace here" })).message).toBe(
      "Something went wrong on our side.",
    );
  });

  it("treats a wrong password as something to correct, not an ended session", () => {
    const error = toAppError(
      failed(401, { error: "Wrong username or password." }, "/login"),
    );
    expect(error).toMatchObject({
      kind: "validation",
      message: "Wrong username or password.",
    });
  });
});
