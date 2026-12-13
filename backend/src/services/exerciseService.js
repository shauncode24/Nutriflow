import pool from "../config/db.js";

export async function listExercises(bodyPart) {
  const { rows } = await pool.query(
    `SELECT id, name, body_part AS "bodyPart", target, equipment, difficulty, description, instructions
     FROM exercise_catalog WHERE body_part = $1 ORDER BY lower(name)`,
    [bodyPart]
  );
  return rows;
}
