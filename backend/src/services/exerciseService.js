import axios from "axios";
import pool from "../config/db.js";
import { env } from "../config/env.js";
import { HttpError } from "../config/httpError.js";

const CACHE_DAYS = 7;
const TIMEOUT_MS = 8000;

async function request(bodyPart) {
  const response = await axios.get(
    `https://exercisedb.p.rapidapi.com/exercises/bodyPart/${encodeURIComponent(bodyPart)}?limit=100`,
    {
      timeout: TIMEOUT_MS,
      headers: { "X-RapidAPI-Key": env.rapidApiKey, "X-RapidAPI-Host": "exercisedb.p.rapidapi.com" },
    }
  );
  if (!Array.isArray(response.data)) throw new Error("Unexpected answer from ExerciseDB");
  return response.data;
}

export async function fetchExercisesByMuscle(bodyPart) {
  const { rows } = await pool.query(
    "SELECT data, fetched_at > now() - make_interval(days => $2) AS fresh FROM exercise_cache WHERE body_part = $1",
    [bodyPart, CACHE_DAYS]
  );
  if (rows[0]?.fresh) return rows[0].data;

  let data;
  try {
    // One retry: the service is sometimes slow to wake.
    data = await request(bodyPart).catch(() => request(bodyPart));
  } catch (error) {
    console.error("ExerciseDB failed:", error.message);
    // An old list is better than none.
    if (rows[0]) return rows[0].data;
    throw new HttpError(502, "The exercise list isn't available right now. Please try again.");
  }

  if (data.length > 0) {
    await pool.query(
      `INSERT INTO exercise_cache (body_part, data) VALUES ($1, $2)
       ON CONFLICT (body_part) DO UPDATE SET data = EXCLUDED.data, fetched_at = now()`,
      [bodyPart, JSON.stringify(data)]
    );
  }
  return data;
}
