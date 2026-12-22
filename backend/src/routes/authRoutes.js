import express from "express";
import { register, login, logout, me, changePassword, deleteAccount } from "../controllers/authController.js";
import { requireAuth } from "../middleware/auth.js";
import { loginLimit, registerLimit, passwordLimit } from "../middleware/rateLimit.js";
import { validate } from "../middleware/validate.js";
import { credentials, passwordChange, accountDelete } from "../validators/schemas.js";

const router = express.Router();

router.post("/register", registerLimit, validate({ body: credentials.register }), register);
router.post("/login", loginLimit, validate({ body: credentials.login }), login);
router.get("/auth/me", requireAuth, me);
router.post("/auth/logout", logout);
router.put("/auth/password", requireAuth, passwordLimit, validate({ body: passwordChange }), changePassword);
router.delete("/auth/account", requireAuth, passwordLimit, validate({ body: accountDelete }), deleteAccount);

export default router;
