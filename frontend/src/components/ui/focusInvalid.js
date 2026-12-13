// Moves to the first input marked as wrong, once React has marked it.
export const focusInvalid = (form) =>
  setTimeout(() => form?.querySelector("[aria-invalid='true']")?.focus());
