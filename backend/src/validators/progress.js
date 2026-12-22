import { z } from "zod";
import { date, id } from "./schemas.js";
import { weight } from "./profile.js";

export const progressRange = z.object({
  to: date,
  days: z.coerce.number().int().min(7).max(365).default(90),
});
// One day of leeway for people ahead of UTC.
const tomorrow = () => new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
const pastDate = date.refine((value) => value <= tomorrow(), "You cannot log a weight for a future date.");

export const weightLog = z.object({ date: pastDate, weightKg: weight });
export const weightParams = z.object({ weightId: id });
