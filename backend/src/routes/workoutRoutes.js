import express from "express";
import {
  getExercise,
  addWorkout,
  getWorkouts,
  getWorkoutSession,
  updateWorkout,
  deleteSession,
  saveWorkoutLogs,
} from "../controllers/workoutController.js";
import { requireAuth } from "../middleware/auth.js";
import { exerciseLimit } from "../middleware/rateLimit.js";
import { validate } from "../middleware/validate.js";
import * as schemas from "../validators/schemas.js";

const router = express.Router();
const params = schemas.sessionParams;

router.get("/getexercise", requireAuth, exerciseLimit, validate({ query: schemas.exerciseQuery }), getExercise);
router.post("/addworkout", requireAuth, validate({ body: schemas.workout }), addWorkout);
router.get("/getworkouts", requireAuth, getWorkouts);
router.get(
  "/getworkoutsession/:session_id",
  requireAuth,
  validate({ params, query: schemas.sessionQuery }),
  getWorkoutSession
);
router.put("/updateworkout/:session_id", requireAuth, validate({ params, body: schemas.workout }), updateWorkout);
router.delete("/deletesession/:session_id", requireAuth, validate({ params }), deleteSession);
router.post("/saveworkoutlogs", requireAuth, validate({ body: schemas.workoutLogs }), saveWorkoutLogs);

export default router;
