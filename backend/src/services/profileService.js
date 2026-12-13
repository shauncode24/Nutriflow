import pool from "../config/db.js";
import { targetsFor } from "./targets.js";

const COLUMNS = `sex, age, height_cm AS "heightCm", weight_kg AS "weightKg", activity, goal`;

// Both are null until the profile has been filled in.
export async function getProfile(userId) {
  const { rows } = await pool.query(`SELECT ${COLUMNS} FROM profiles WHERE user_id = $1`, [userId]);
  const profile = rows[0] ?? null;
  return { profile, targets: profile && targetsFor(profile) };
}

export async function saveProfile(userId, { sex, age, heightCm, weightKg, activity, goal }) {
  await pool.query(
    `INSERT INTO profiles (user_id, sex, age, height_cm, weight_kg, activity, goal) VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (user_id) DO UPDATE SET sex = EXCLUDED.sex, age = EXCLUDED.age, height_cm = EXCLUDED.height_cm,
       weight_kg = EXCLUDED.weight_kg, activity = EXCLUDED.activity, goal = EXCLUDED.goal, updated_at = now()`,
    [userId, sex, age, heightCm, weightKg, activity, goal],
  );
  return getProfile(userId);
}
