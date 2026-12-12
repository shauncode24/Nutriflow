import express from "express";
import { search, resolve, report } from "../controllers/foodController.js";
import { requireAuth } from "../middleware/auth.js";
import { searchLimit, resolveLimit, reportLimit } from "../middleware/rateLimit.js";
import { validate } from "../middleware/validate.js";
import * as schemas from "../validators/schemas.js";

const router = express.Router();

router.get("/foods/search", requireAuth, searchLimit, validate({ query: schemas.foodSearch }), search);
router.post("/foods/resolve", requireAuth, resolveLimit, validate({ body: schemas.foodResolve }), resolve);
router.post("/foods/:foodId/report", requireAuth, reportLimit, validate({ params: schemas.foodParams }), report);

export default router;
