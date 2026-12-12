import express from "express";
import { addFood, getFood, deleteFood, clearFoods } from "../controllers/foodController.js";
import { requireAuth } from "../middleware/auth.js";
import { searchLimit } from "../middleware/rateLimit.js";
import { validate } from "../middleware/validate.js";
import * as schemas from "../validators/schemas.js";

const router = express.Router();

router.post("/addfood", requireAuth, searchLimit, validate({ body: schemas.addFood }), addFood);
router.get("/getfood", requireAuth, getFood);
router.delete("/deletefood", requireAuth, validate({ body: schemas.deleteFood }), deleteFood);
router.post("/clearfoods", requireAuth, clearFoods);

export default router;
