import pool from "../config/db.js";
import { transaction } from "../config/transaction.js";
import { getProfile } from "./profileService.js";

// Dates are read as text: as JavaScript Dates they would shift with the time zone.
const within = (column) => `${column} > $2::date - $3::int AND ${column} <= $2::date`;

export async function getProgress(userId, to, days) {
  const range = [userId, to, days];
  const rows = async (sql, values = range) => (await pool.query(sql, values)).rows;

  const [weights, calories, volume, records, { targets }] = await Promise.all([
    rows(`SELECT id, log_date::text AS date, weight_kg AS weight FROM weight_logs
          WHERE user_id = $1 AND ${within("log_date")} ORDER BY log_date`),
    rows(`SELECT entry_date::text AS date, sum(calories)::numeric(10,2) AS calories FROM diary_entries
          WHERE user_id = $1 AND ${within("entry_date")} GROUP BY entry_date ORDER BY entry_date`),
    rows(`SELECT log_date::text AS date, sum(weight * reps)::numeric(12,2) AS volume FROM workout_logs
          WHERE user_id = $1 AND ${within("log_date")} GROUP BY log_date HAVING sum(weight * reps) > 0
          ORDER BY log_date`),
    // The best set of each exercise ever: heaviest, then most reps, then the first time it was done.
    rows(
      `SELECT exercise, weight, reps, date FROM (
         SELECT DISTINCT ON (lower(e.exercise_name))
           e.exercise_name AS exercise, w.weight, w.reps, w.log_date::text AS date
         FROM workout_logs w JOIN exercises e ON e.exercise_id = w.exercise_id
         WHERE w.user_id = $1 AND (w.weight > 0 OR w.reps > 0)
         ORDER BY lower(e.exercise_name), w.weight DESC NULLS LAST, w.reps DESC NULLS LAST, w.log_date
       ) best ORDER BY lower(exercise)`,
      [userId],
    ),
    getProfile(userId),
  ]);

  return {
    weights,
    calories,
    volume,
    records,
    targetCalories: targets?.calories ?? null,
  };
}

export async function logWeight(userId, date, weightKg) {
  await transaction(async (client) => {
    await client.query(
      `INSERT INTO weight_logs (user_id, log_date, weight_kg) VALUES ($1, $2, $3)
       ON CONFLICT (user_id, log_date) DO UPDATE SET weight_kg = EXCLUDED.weight_kg`,
      [userId, date, weightKg],
    );
    // The newest weight is the one the targets are worked out from.
    await client.query(
      `UPDATE profiles SET weight_kg = $3, updated_at = now() WHERE user_id = $1
       AND NOT EXISTS (SELECT 1 FROM weight_logs WHERE user_id = $1 AND log_date > $2)`,
      [userId, date, weightKg],
    );
  });
}

export async function deleteWeight(userId, weightId) {
  const deleted = await pool.query("DELETE FROM weight_logs WHERE id = $1 AND user_id = $2", [weightId, userId]);
  return deleted.rowCount > 0;
}
