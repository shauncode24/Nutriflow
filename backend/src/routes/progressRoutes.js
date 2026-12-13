import express from "express";
import { read, addWeight, removeWeight } from "../controllers/progressController.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import * as schemas from "../validators/progress.js";

const router = express.Router();

router.get("/progress", requireAuth, validate({ query: schemas.progressRange }), read);
router.post("/weights", requireAuth, validate({ body: schemas.weightLog }), addWeight);
router.delete("/weights/:weightId", requireAuth, validate({ params: schemas.weightParams }), removeWeight);

export default router;
