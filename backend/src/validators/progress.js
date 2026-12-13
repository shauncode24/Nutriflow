import { z } from "zod";
import { date, id } from "./schemas.js";
import { weight } from "./profile.js";

export const progressRange = z.object({
  to: date,
  days: z.coerce.number().int().min(7).max(365).default(90),
});
export const weightLog = z.object({ date, weightKg: weight });
export const weightParams = z.object({ weightId: id });
