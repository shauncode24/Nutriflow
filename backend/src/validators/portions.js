import { z } from "zod";

// Empty means "use the usual size".
const size = (name, min, max) =>
  z.number().min(min, `A ${name} weighs at least ${min} g.`).max(max, `A ${name} weighs at most ${max} g.`).nullable();

export const portions = z.object({
  bowlGrams: size("bowl", 50, 600),
  rotiGrams: size("roti", 15, 150),
});
