// Checks a form before it is sent, with the server's limits. Returns { field: message } for what is wrong.
// Rules: { label, required, min, max, minLength, message }. `values` holds the inputs' text.
export function checkFields(rules, values) {
  const errors = {};
  for (const [field, rule] of Object.entries(rules)) {
    const value = String(values[field] ?? "").trim();
    const { label, required, min, max, minLength } = rule;
    if (!value) {
      if (required) errors[field] = rule.message ?? `Enter ${label}.`;
    } else if (minLength && value.length < minLength) {
      errors[field] = `Use at least ${minLength} characters.`;
    } else if (min !== undefined && Number(value) < min) {
      errors[field] = `Must be at least ${min}.`;
    } else if (max !== undefined && Number(value) > max) {
      errors[field] = `Must be at most ${max}.`;
    }
  }
  return errors;
}
