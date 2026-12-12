import express from "express";
import { register, login, logout, me } from "../controllers/authController.js";
import { requireAuth } from "../middleware/auth.js";
import { loginLimit, registerLimit } from "../middleware/rateLimit.js";
import { validate } from "../middleware/validate.js";
import { credentials } from "../validators/schemas.js";

const router = express.Router();

router.post("/register", registerLimit, validate({ body: credentials.register }), register);
router.post("/login", loginLimit, validate({ body: credentials.login }), login);
router.get("/auth/me", requireAuth, me);
router.post("/auth/logout", logout);

export default router;
