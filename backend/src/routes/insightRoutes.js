import express from "express";
import { getInsights } from "../controllers/insightController.js";
import { requireAuth } from "../middleware/auth.js";
import { insightLimit } from "../middleware/rateLimit.js";
import { validate } from "../middleware/validate.js";
import { planParams } from "../validators/schemas.js";

const router = express.Router();

router.get("/getinsights/:planId", requireAuth, insightLimit, validate({ params: planParams }), getInsights);

export default router;
