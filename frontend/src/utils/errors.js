// The only place that reads a failed request. Everything shown to a person comes out of here.
const KINDS = {
  offline: ["You're offline", "You're offline. Check your connection.", true],
  timeout: ["Too slow", "That took too long.", true],
  validation: ["Check this", "Check what you entered and try again.", false],
  session: ["Signed out", "Please sign in again.", false],
  not_found: ["Not found", "This no longer exists.", false],
  rate_limit: ["Slow down", "Too many requests. Wait a few minutes.", true],
  unavailable: [
    "Not available",
    "That isn't available just now. Please try again.",
    true,
  ],
  server: ["Something went wrong", "Something went wrong on our side.", true],
};

export function appError(kind, { title, message, field = null } = {}) {
  const [defaultTitle, defaultMessage, retryable] = KINDS[kind];
  return {
    kind,
    title: title || defaultTitle,
    message: message || defaultMessage,
    field,
    retryable,
  };
}

// A check made in the browser, before anything is sent.
export const invalid = (message, field) =>
  appError("validation", { message, field });

// Server field names, as a person would say them.
const LABELS = {
  username: "Username",
  pass: "Password",
  name: "Name",
  quantity: "Quantity",
  unit: "Unit",
  date: "Date",
  age: "Age",
  heightCm: "Height",
  weightKg: "Weight",
  sex: "Sex",
  activity: "Activity",
  goal: "Goal",
  calories: "Calories",
  proteins: "Protein",
  carbs: "Carbs",
  fats: "Fat",
  fibre: "Fibre",
  iron: "Iron",
  servingUnit: "Serving name",
  servingGrams: "Serving weight",
  bowlGrams: "Bowl size",
  rotiGrams: "Roti size",
  workoutName: "Workout name",
};

// The validator's own wording ("Too big: expected number to be <=600") is not for people.
function plain(message, field) {
  if (!/^(Too (big|small)|Invalid|Unrecognized|Required)\b/.test(message))
    return message;
  const label = LABELS[field?.split(".").at(-1)] ?? "That value";
  const bound = message.match(
    /^Too (big|small):.*?(<=|>=|<|>)\s*(-?[\d.]+)\s*(characters)?/,
  );
  if (!bound) return `${label} is not valid.`;
  const [, way, , limit, characters] = bound;
  if (characters)
    return `${label} must be ${limit} characters or ${way === "big" ? "fewer" : "more"}.`;
  return `${label} must be ${limit} or ${way === "big" ? "less" : "more"}.`;
}

// `context` says what failed, such as "Couldn't load your diary", and becomes the title.
export function toAppError(error, context) {
  const make = (kind, extra) => appError(kind, { title: context, ...extra });
  const response = error?.response;

  if (!response) {
    if (error?.code === "ECONNABORTED" || error?.code === "ETIMEDOUT")
      return make("timeout");
    if (error?.code === "ERR_NETWORK" || globalThis.navigator?.onLine === false)
      return make("offline");
    // A fault in the app itself.
    return make("server");
  }

  const { status, data } = response;
  const sent = typeof data?.error === "string" ? data.error : "";
  const field = data?.field ?? null;
  // The message may still start with the validator's path, as "items.0.quantity: ...".
  const message =
    sent &&
    plain(
      field && sent.startsWith(`${field}: `)
        ? sent.slice(field.length + 2)
        : sent,
      field,
    );

  // Signing in with the wrong password is not an ended session.
  if (status === 401)
    return error.config?.url === "/login"
      ? make("validation", { message })
      : make("session");
  // A full sentence was written for people; "Plan not found" was not.
  if (status === 404)
    return make("not_found", {
      message: sent.endsWith(".") ? sent : undefined,
    });
  if (status === 429) return make("rate_limit", { message });
  if (status === 502 || status === 503) return make("unavailable", { message });
  if (status >= 400 && status < 500)
    return make("validation", { message, field });
  return make("server");
}
