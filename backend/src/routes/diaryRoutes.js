import express from "express";
import { day, add, update, remove, fromPlan, fromSavedMeal } from "../controllers/diaryController.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import * as schemas from "../validators/diary.js";

const router = express.Router();
const params = schemas.entryParams;

router.get("/diary", requireAuth, validate({ query: schemas.diaryDay }), day);
router.post("/diary", requireAuth, validate({ body: schemas.diaryAdd }), add);
router.post("/diary/from-plan", requireAuth, validate({ body: schemas.diaryFromPlan }), fromPlan);
router.post("/diary/from-saved-meal", requireAuth, validate({ body: schemas.diaryFromSavedMeal }), fromSavedMeal);
router.put("/diary/:entryId", requireAuth, validate({ params, body: schemas.diaryEdit }), update);
router.delete("/diary/:entryId", requireAuth, validate({ params }), remove);

export default router;
