import express from "express";
import { list, create, update, remove } from "../controllers/customFoodController.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { customFood } from "../validators/customFood.js";
import { foodParams as params } from "../validators/schemas.js";

const router = express.Router();

router.get("/foods/custom", requireAuth, list);
router.post("/foods/custom", requireAuth, validate({ body: customFood }), create);
router.put("/foods/custom/:foodId", requireAuth, validate({ params, body: customFood }), update);
router.delete("/foods/custom/:foodId", requireAuth, validate({ params }), remove);

export default router;
