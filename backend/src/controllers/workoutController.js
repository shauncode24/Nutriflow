import pool from "../config/db.js";
import { transaction } from "../config/transaction.js";
import { writePlan } from "../services/workoutService.js";
import { fetchExercisesByMuscle } from "../services/exerciseService.js";

export const getExercise = async (req, res) => {
  const { muscle } = req.query;
  console.log("PARAMETER: ", muscle);

  if (!muscle) {
    return res.status(400).json({ error: "Missing muscle parameter" });
  }

  try {
    const data = await fetchExercisesByMuscle(muscle);
    res.json(data);
  } catch (error) {
    console.error("Error fetching exercise data:", error);
    res.status(500).json({ error: "Unable to fetch exercise data" });
  }
};

export const addWorkout = async (req, res) => {
  const { workoutName } = req.body;
  const userId = req.userId;

  try {
    await transaction(async (client) => {
      const session = await client.query(
        "INSERT INTO sessions (user_id, session_name) VALUES ($1, $2) RETURNING session_id",
        [userId, workoutName]
      );
      await writePlan(client, userId, session.rows[0].session_id, req.body);
    });
    res.status(200).json({ message: "Workout saved successfully" });
  } catch (err) {
    console.error("Error saving workout:", err.message);
    res.status(500).json({ error: "Failed to save workout" });
  }
};

export const getWorkouts = async (req, res) => {
  const userId = req.userId;

  try {
    const workoutRes = await pool.query(
      "SELECT * FROM sessions where user_id = $1",
      [userId]
    );
    res.json(workoutRes.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch workouts" });
  }
};

export const getWorkoutSession = async (req, res) => {
  const userId = req.userId;
  const sessionId = req.params.session_id;
  const dayFilter = req.query.day || "";
  const logDate = req.query.date || new Date().toISOString().split("T")[0];

  let workoutListFiltered = {};

  try {
    const sessionResult = await pool.query(
      "SELECT * FROM sessions WHERE session_id = $1 AND user_id = $2",
      [sessionId, userId]
    );
    const session = sessionResult.rows[0];
    if (!session) return res.status(404).json({ error: "Workout not found" });

    const daysResult = await pool.query(
      "SELECT * FROM workout_days WHERE session_id = $1 AND user_id = $2",
      [sessionId, userId]
    );
    const days = daysResult.rows;

    const workoutList = {};
    const selectedMuscles = {};
    const selectedDays = [];

    for (const day of days) {
      const dayName = day.day_name;
      selectedDays.push(dayName);

      const musclesResult = await pool.query(
        "SELECT * FROM day_muscles WHERE session_id = $1 AND user_id = $2 AND day_id = $3",
        [sessionId, userId, day.day_id]
      );
      const muscles = musclesResult.rows;

      selectedMuscles[dayName] = [];
      workoutList[dayName] = [];

      for (const muscle of muscles) {
        selectedMuscles[dayName].push(muscle.muscle);

        const exercisesResult = await pool.query(
          "SELECT * FROM exercises WHERE session_id = $1 AND user_id = $2 AND day_id = $3 AND muscle_id = $4 AND archived_at IS NULL ORDER BY exercise_id",
          [sessionId, userId, day.day_id, muscle.muscle_id]
        );
        const exercises = exercisesResult.rows;

        for (const exercise of exercises) {
          const setsResult = await pool.query(
            "SELECT * FROM exercise_sets WHERE exercise_id = $1 AND user_id = $2 ORDER BY reps_id",
            [exercise.exercise_id, userId]
          );
          const sets = setsResult.rows;
          console.log("SETS: ", sets);

          const logsResult = await pool.query(
            `SELECT set_number, weight, reps FROM workout_logs WHERE exercise_id = $1 AND user_id = $2 AND log_date = $3 ORDER BY set_number ASC`,
            [exercise.exercise_id, userId, logDate]
          );
          const loggedSets = logsResult.rows;

          const mergedSets = sets.map((set, idx) => {
            const log = loggedSets.find((l) => l.set_number === idx + 1);
            return {
              setNumber: idx + 1,
              targetReps: set.no_of_reps,
              weight: log ? log.weight : "",
              reps: log ? log.reps : "",
            };
          });

          workoutList[dayName].push({
            bodyPart: exercise.body_part,
            equipment: exercise.equipment,
            id: exercise.exercise_id,
            exerciseId: exercise.exercise_id,
            name: exercise.exercise_name,
            target: exercise.target,
            part: exercise.part,
            secondaryMuscles: exercise.secondary_muscles || [],
            instructions: exercise.instructions || [],
            description: exercise.exercise_desc,
            difficulty: exercise.difficulty,
            category: exercise.category,
            sets: sets.length,
            reps: sets.map((s) => s.no_of_reps),
            mergedSets,
          });
        }
      }
    }

    if (dayFilter) {
      workoutListFiltered = workoutList[dayFilter];
      console.log("Filtered list", workoutListFiltered);
    }

    res.json({
      workoutName: session.session_name,
      selectedDays,
      workoutList,
      workoutListFiltered,
      selectedMuscles,
      exercises: {},
      workoutId: session.session_id,
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server error");
  }
};

export const updateWorkout = async (req, res) => {
  const userId = req.userId;
  const sessionId = req.params.session_id;

  try {
    const found = await transaction(async (client) => {
      const updated = await client.query(
        "UPDATE sessions SET session_name = $1 WHERE session_id = $2 AND user_id = $3",
        [req.body.workoutName, sessionId, userId]
      );
      if (updated.rowCount === 0) return false;
      await writePlan(client, userId, sessionId, req.body);
      return true;
    });
    if (!found) return res.status(404).json({ error: "Workout not found" });
    res.status(200).json({ message: "Workout Updated Successfully" });
  } catch (err) {
    console.error("Error updating workout:", err.message);
    res.status(500).send("Server error while updating workout");
  }
};

export const deleteSession = async (req, res) => {
  const userId = req.userId;
  const sessionId = req.params.session_id;

  try {
    await pool.query(
      "DELETE FROM sessions WHERE session_id = $1 AND user_id = $2",
      [sessionId, userId]
    );
    res.status(200).json({ message: "Workout saved successfully" });
  } catch (err) {
    console.error("Error deleting session:", err.message);
    res.status(500).json({ error: "Failed to delete session" });
  }
};

export const saveWorkoutLogs = async (req, res) => {
  const { session_id, date, logs, dayName } = req.body;
  const userId = req.userId;

  const logDate = date || new Date().toISOString().split("T")[0];
  const toNumber = (value) => (value === "" || value === undefined || value === null ? null : Number(value));

  try {
    const owned = await pool.query("SELECT 1 FROM sessions WHERE session_id = $1 AND user_id = $2", [session_id, userId]);
    if (owned.rowCount === 0) return res.status(404).json({ error: "Workout not found" });

    // logs structure: { muscle: { exerciseId: { setNumber: { weight, reps } } } }
    await transaction(async (client) => {
      for (const [muscle, byExercise] of Object.entries(logs ?? {})) {
        for (const [exerciseId, bySet] of Object.entries(byExercise)) {
          for (const [setNumber, set] of Object.entries(bySet)) {
            await client.query(
              `INSERT INTO workout_logs
                (session_id, user_id, day_name, muscle, exercise_id, set_number, weight, reps, log_date)
               SELECT $1, $2, $3, $4, $5, $6, $7, $8, $9
               WHERE EXISTS (SELECT 1 FROM exercises WHERE exercise_id = $5 AND session_id = $1)
               ON CONFLICT (session_id, log_date, exercise_id, set_number)
               DO UPDATE SET weight = EXCLUDED.weight, reps = EXCLUDED.reps`,
              [session_id, userId, dayName, muscle, Number(exerciseId), Number(setNumber), toNumber(set.weight), toNumber(set.reps), logDate]
            );
          }
        }
      }
    });

    res.status(200).json({ message: "Workout logs saved successfully" });
  } catch (err) {
    console.error("Error saving workout logs:", err.message);
    res.status(500).json({ error: "Failed to save workout logs" });
  }
};
