import express from "express";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { suggest } from "../services/suggestionService.js";
import { suggestions } from "../validators/suggestions.js";

const router = express.Router();

router.get("/suggestions", requireAuth, validate({ query: suggestions }), async (req, res) => {
  const { date, nutrient } = req.valid.query;
  res.json(await suggest(req.userId, date, nutrient));
});

export default router;
