// "Cable Cross-Over (Variation)" is shown from public/exercises/cable-cross-over-variation.gif.
export const gifFile = (name) =>
  `${name
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")}.gif`;
