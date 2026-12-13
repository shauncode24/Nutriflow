import express from "express";
import { list, create, update, remove } from "../controllers/savedMealController.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { savedMeal, savedMealParams as params } from "../validators/savedMeal.js";

const router = express.Router();

router.get("/saved-meals", requireAuth, list);
router.post("/saved-meals", requireAuth, validate({ body: savedMeal }), create);
router.put("/saved-meals/:mealId", requireAuth, validate({ params, body: savedMeal }), update);
router.delete("/saved-meals/:mealId", requireAuth, validate({ params }), remove);

export default router;
