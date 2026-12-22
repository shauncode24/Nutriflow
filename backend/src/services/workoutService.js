import pool from "../config/db.js";

// A saved workout with what was logged on one date, or null if it is not this user's.
// One query per table, however many exercises there are.
export async function loadWorkout(userId, sessionId, logDate) {
  const session = (
    await pool.query("SELECT * FROM sessions WHERE session_id = $1 AND user_id = $2 AND archived_at IS NULL", [
      sessionId,
      userId,
    ])
  ).rows[0];
  if (!session) return null;

  const rows = async (sql, values = [sessionId, userId]) => (await pool.query(sql, values)).rows;
  const [days, muscles, exercises, sets, logs] = await Promise.all([
    rows("SELECT * FROM workout_days WHERE session_id = $1 AND user_id = $2 ORDER BY day_id"),
    rows("SELECT * FROM day_muscles WHERE session_id = $1 AND user_id = $2 ORDER BY muscle_id"),
    rows("SELECT * FROM exercises WHERE session_id = $1 AND user_id = $2 AND archived_at IS NULL ORDER BY exercise_id"),
    rows("SELECT * FROM exercise_sets WHERE session_id = $1 AND user_id = $2 ORDER BY reps_id"),
    rows(
      "SELECT exercise_id, set_number, weight, reps FROM workout_logs WHERE session_id = $1 AND user_id = $2 AND log_date = $3",
      [sessionId, userId, logDate]
    ),
  ]);
  const setsOf = Map.groupBy(sets, (set) => set.exercise_id);
  const logsOf = Map.groupBy(logs, (log) => log.exercise_id);
  const exercisesOf = Map.groupBy(exercises, (exercise) => exercise.muscle_id);

  const describe = (exercise) => {
    const planned = setsOf.get(exercise.exercise_id) ?? [];
    const logged = logsOf.get(exercise.exercise_id) ?? [];
    return {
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
      sets: planned.length,
      reps: planned.map((set) => set.no_of_reps),
      mergedSets: planned.map((set, index) => {
        const log = logged.find((entry) => entry.set_number === index + 1);
        return {
          setNumber: index + 1,
          targetReps: set.no_of_reps,
          weight: log ? log.weight : "",
          reps: log ? log.reps : "",
        };
      }),
    };
  };

  const workoutList = {};
  const selectedMuscles = {};
  for (const day of days) {
    const own = muscles.filter((muscle) => muscle.day_id === day.day_id);
    selectedMuscles[day.day_name] = own.map((muscle) => muscle.muscle);
    workoutList[day.day_name] = own.flatMap((muscle) =>
      (exercisesOf.get(muscle.muscle_id) ?? []).filter((e) => e.day_id === day.day_id).map(describe)
    );
  }

  return {
    workoutName: session.session_name,
    selectedDays: days.map((day) => day.day_name),
    workoutList,
    selectedMuscles,
    workoutId: session.session_id,
  };
}

// Writes a workout plan by updating rows in place, so exercise IDs (and the sets logged against them) survive edits.
export async function writePlan(client, userId, sessionId, { selectedDays = [], selectedMuscles = {}, workoutList = {} }) {
  const days = await client.query("SELECT day_id, day_name FROM workout_days WHERE session_id = $1", [sessionId]);
  const muscles = await client.query("SELECT muscle_id, day_id, muscle FROM day_muscles WHERE session_id = $1", [sessionId]);
  const exercises = await client.query(
    "SELECT exercise_id FROM exercises WHERE session_id = $1 AND archived_at IS NULL",
    [sessionId]
  );

  const existing = new Set(exercises.rows.map((r) => r.exercise_id));
  const keptDays = [];
  const keptMuscles = [];
  const keptExercises = [];

  for (const dayName of selectedDays) {
    const dayId =
      days.rows.find((d) => d.day_name === dayName)?.day_id ??
      (
        await client.query(
          "INSERT INTO workout_days (session_id, user_id, day_name) VALUES ($1, $2, $3) RETURNING day_id",
          [sessionId, userId, dayName]
        )
      ).rows[0].day_id;
    keptDays.push(dayId);

    const muscleIds = new Map();
    for (const muscle of selectedMuscles[dayName] ?? []) {
      const muscleId =
        muscles.rows.find((m) => m.day_id === dayId && m.muscle === muscle)?.muscle_id ??
        (
          await client.query(
            "INSERT INTO day_muscles (session_id, day_id, user_id, muscle) VALUES ($1, $2, $3, $4) RETURNING muscle_id",
            [sessionId, dayId, userId, muscle]
          )
        ).rows[0].muscle_id;
      muscleIds.set(muscle, muscleId);
      keptMuscles.push(muscleId);
    }

    for (const exercise of workoutList[dayName] ?? []) {
      const part = exercise.part || exercise.bodyPart;
      const muscleId = muscleIds.get(exercise.target) ?? muscleIds.get(part);
      // The muscle was removed from this day, so the planner no longer shows the exercise.
      if (muscleId === undefined) continue;

      const reps = exercise.reps ?? [];
      const values = [dayId, muscleId, exercise.name, exercise.description, reps.length, part, exercise.target];
      let exerciseId = exercise.exerciseId;

      if (existing.has(exerciseId) && !keptExercises.includes(exerciseId)) {
        await client.query(
          "UPDATE exercises SET day_id = $1, muscle_id = $2, exercise_name = $3, exercise_desc = $4, sets = $5, part = $6, target = $7 WHERE exercise_id = $8",
          [...values, exerciseId]
        );
      } else {
        const inserted = await client.query(
          "INSERT INTO exercises (day_id, muscle_id, exercise_name, exercise_desc, sets, part, target, session_id, user_id, external_id, instructions) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING exercise_id",
          [...values, sessionId, userId, exercise.id == null ? null : String(exercise.id), JSON.stringify(exercise.instructions ?? [])]
        );
        exerciseId = inserted.rows[0].exercise_id;
      }
      keptExercises.push(exerciseId);

      await client.query("DELETE FROM exercise_sets WHERE exercise_id = $1", [exerciseId]);
      for (const count of reps) {
        await client.query(
          "INSERT INTO exercise_sets (exercise_id, user_id, no_of_reps, session_id) VALUES ($1, $2, $3, $4)",
          [exerciseId, userId, Number(count) || 0, sessionId]
        );
      }
    }
  }

  await client.query(
    "UPDATE exercises SET archived_at = now() WHERE session_id = $1 AND archived_at IS NULL AND exercise_id <> ALL($2::int[])",
    [sessionId, keptExercises]
  );
  await client.query("DELETE FROM day_muscles WHERE session_id = $1 AND muscle_id <> ALL($2::int[])", [sessionId, keptMuscles]);
  await client.query("DELETE FROM workout_days WHERE session_id = $1 AND day_id <> ALL($2::int[])", [sessionId, keptDays]);
}
