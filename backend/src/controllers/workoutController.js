import pool from "../config/db.js";
import { transaction } from "../config/transaction.js";
import { loadWorkout, writePlan } from "../services/workoutService.js";
import { listExercises } from "../services/exerciseService.js";

export const getExercise = async (req, res) => {
  res.json(await listExercises(req.valid.query.muscle));
};

export const MAX_WORKOUTS = 100;

export const addWorkout = async (req, res) => {
  const workout = req.valid.body;
  const userId = req.userId;
  const count = await pool.query(
    "SELECT count(*)::int AS n FROM sessions WHERE user_id = $1 AND archived_at IS NULL",
    [userId]
  );
  if (count.rows[0].n >= MAX_WORKOUTS) {
    return res.status(400).json({ error: `You can keep up to ${MAX_WORKOUTS} workouts. Delete one first.` });
  }

  await transaction(async (client) => {
    const session = await client.query(
      "INSERT INTO sessions (user_id, session_name) VALUES ($1, $2) RETURNING session_id",
      [userId, workout.workoutName]
    );
    await writePlan(client, userId, session.rows[0].session_id, workout);
  });
  res.status(200).json({ message: "Workout saved successfully" });
};

export const getWorkouts = async (req, res) => {
  const result = await pool.query(
    `SELECT session_id, user_id, session_name, created_at FROM sessions
     WHERE user_id = $1 AND archived_at IS NULL ORDER BY session_id`,
    [req.userId]
  );
  res.json(result.rows);
};

export const getWorkoutSession = async (req, res) => {
  const dayFilter = req.valid.query.day || "";
  const logDate = req.valid.query.date || new Date().toISOString().split("T")[0];
  const workout = await loadWorkout(req.userId, req.valid.params.session_id, logDate);
  if (!workout) return res.status(404).json({ error: "Workout not found" });

  res.json({ ...workout, workoutListFiltered: dayFilter ? workout.workoutList[dayFilter] : {}, exercises: {} });
};

export const updateWorkout = async (req, res) => {
  const userId = req.userId;
  const { session_id: sessionId } = req.valid.params;
  const workout = req.valid.body;

  const found = await transaction(async (client) => {
    const updated = await client.query(
      "UPDATE sessions SET session_name = $1 WHERE session_id = $2 AND user_id = $3 AND archived_at IS NULL",
      [workout.workoutName, sessionId, userId]
    );
    if (updated.rowCount === 0) return false;
    await writePlan(client, userId, sessionId, workout);
    return true;
  });
  if (!found) return res.status(404).json({ error: "Workout not found" });
  res.status(200).json({ message: "Workout Updated Successfully" });
};

export const deleteSession = async (req, res) => {
  // Archived, not removed: the sets logged in it stay in progress.
  const deleted = await pool.query(
    "UPDATE sessions SET archived_at = now() WHERE session_id = $1 AND user_id = $2 AND archived_at IS NULL",
    [req.valid.params.session_id, req.userId]
  );
  if (deleted.rowCount === 0) return res.status(404).json({ error: "Workout not found" });
  res.status(200).json({ message: "Workout deleted" });
};

export const saveWorkoutLogs = async (req, res) => {
  const { session_id, date, logs, dayName } = req.valid.body;
  const userId = req.userId;

  const logDate = date;
  const toNumber = (value) => (value === "" || value === undefined ? null : value);

  const owned = await pool.query(
    "SELECT 1 FROM sessions WHERE session_id = $1 AND user_id = $2 AND archived_at IS NULL",
    [session_id, userId]
  );
  if (owned.rowCount === 0) return res.status(404).json({ error: "Workout not found" });

  // Every exercise logged must belong to this workout, on this day, under this body part.
  const entries = Object.entries(logs).flatMap(([muscle, byExercise]) =>
    Object.entries(byExercise).map(([id, bySet]) => ({ muscle, id: Number(id), sets: Object.keys(bySet).map(Number) }))
  );
  const { rows } = await pool.query(
    `SELECT e.exercise_id AS id, e.part, e.target, d.day_name AS day, m.muscle,
       (SELECT count(*)::int FROM exercise_sets s WHERE s.exercise_id = e.exercise_id) AS sets
     FROM exercises e
     LEFT JOIN workout_days d ON d.day_id = e.day_id
     LEFT JOIN day_muscles m ON m.muscle_id = e.muscle_id
     WHERE e.session_id = $1 AND e.user_id = $2 AND e.archived_at IS NULL AND e.exercise_id = ANY($3::int[])`,
    [session_id, userId, entries.map((entry) => entry.id)]
  );
  const saved = new Map(rows.map((row) => [row.id, row]));
  for (const { muscle, id, sets } of entries) {
    const exercise = saved.get(id);
    if (!exercise) return res.status(404).json({ error: "Exercise not found" });
    const planned =
      exercise.day === dayName &&
      [exercise.muscle, exercise.target, exercise.part].includes(muscle) &&
      sets.every((set) => set <= exercise.sets);
    if (!planned) return res.status(400).json({ error: "That set is not part of this workout. Reload and try again." });
  }

  // logs structure: { muscle: { exerciseId: { setNumber: { weight, reps } } } }
  await transaction(async (client) => {
    for (const [muscle, byExercise] of Object.entries(logs)) {
      for (const [exerciseId, bySet] of Object.entries(byExercise)) {
        for (const [setNumber, set] of Object.entries(bySet)) {
          await client.query(
            `INSERT INTO workout_logs
              (session_id, user_id, day_name, muscle, exercise_id, set_number, weight, reps, log_date)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
             ON CONFLICT (session_id, log_date, exercise_id, set_number)
             DO UPDATE SET weight = EXCLUDED.weight, reps = EXCLUDED.reps`,
            [session_id, userId, dayName, muscle, Number(exerciseId), Number(setNumber), toNumber(set.weight), toNumber(set.reps), logDate]
          );
        }
      }
    }
  });

  res.status(200).json({ message: "Workout logs saved successfully" });
};
