import express from "express";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { getPortions, savePortions } from "../services/portions.js";
import { portions } from "../validators/portions.js";

const router = express.Router();

router.get("/portions", requireAuth, async (req, res) => res.json(await getPortions(req.userId)));
router.put("/portions", requireAuth, validate({ body: portions }), async (req, res) =>
  res.json(await savePortions(req.userId, req.valid.body)),
);

export default router;
