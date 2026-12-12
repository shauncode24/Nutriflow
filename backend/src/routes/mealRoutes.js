import express from "express";
import { getPlans, getPlan, createPlan, updatePlan, deletePlan } from "../controllers/mealController.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import * as schemas from "../validators/schemas.js";

const router = express.Router();
const params = schemas.planParams;

router.get("/plans", requireAuth, getPlans);
router.post("/plans", requireAuth, validate({ body: schemas.plan }), createPlan);
router.get("/plans/:planId", requireAuth, validate({ params }), getPlan);
router.put("/plans/:planId", requireAuth, validate({ params, body: schemas.plan }), updatePlan);
router.delete("/plans/:planId", requireAuth, validate({ params }), deletePlan);

export default router;
