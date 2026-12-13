import { z } from "zod";
import { date } from "./schemas.js";

export const suggestions = z.object({
  date,
  nutrient: z.enum(["proteins", "fibre", "iron"]).optional(),
});
