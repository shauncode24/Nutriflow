import express from "express";
import { read, save } from "../controllers/profileController.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { profile } from "../validators/profile.js";

const router = express.Router();

router.get("/profile", requireAuth, read);
router.put("/profile", requireAuth, validate({ body: profile }), save);

export default router;
