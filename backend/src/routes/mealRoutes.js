import express from "express";
import { addMeal, getPlans, getPlan, deletePlan } from "../controllers/mealController.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import * as schemas from "../validators/schemas.js";

const router = express.Router();

router.post("/addMeal", requireAuth, validate({ body: schemas.savePlan }), addMeal);
router.get("/plans", requireAuth, getPlans);
router.get("/getplan/:planId", requireAuth, validate({ params: schemas.planParams }), getPlan);
router.delete("/deleteplan", requireAuth, validate({ body: schemas.deletePlan }), deletePlan);

export default router;
