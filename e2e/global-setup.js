// Starts the built app against a temporary database, and drops the database afterwards.
// Set E2E_BASE_URL to run the tests against a deployed app instead.
import pg from "pg";
import createDatabase from "../backend/test/helpers/testDatabase.js";

export const PORT = 4173;

const FOODS = [
  // name, serving unit, serving grams, kcal, protein, carbs and fat per 100 g
  ["Toor dal", "bowl", 150, 120, 6, 16, 3],
  ["Steamed rice", "bowl", 150, 130, 3, 28, 0.5],
  ["Chapati", "chapati", 40, 300, 9, 55, 5],
  ["Rajma curry", "bowl", 150, 140, 8, 18, 4],
];

const EXERCISES = [
  // name, equipment, instructions
  ["barbell bench press", "barbell", ["Lie on the bench.", "Press the bar up."]],
  ["push-up", "body weight", ["Keep your body straight."]],
];

async function seed(url) {
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  for (const [name, unit, grams, ...per100] of FOODS) {
    const alias = name.toLowerCase();
    const perServing = per100.map((value) => (value * grams) / 100);
    await client.query(
      `INSERT INTO foods (code, name, source, aliases, search_text, serving_unit, serving_grams,
         kcal_100g, protein_100g, carbs_100g, fat_100g, serving_kcal, serving_protein, serving_carbs, serving_fat)
       VALUES ($1, $2, 'INDB', $3, $1, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
      [alias, name, [alias], unit, grams, ...per100, ...perServing]
    );
  }
  // Something for "Complete my plate" to suggest when iron is short.
  await client.query("UPDATE foods SET iron_100g = 3, serving_iron = 4.5 WHERE name = 'Rajma curry'");
  for (const [name, equipment, instructions] of EXERCISES) {
    await client.query(
      `INSERT INTO exercise_catalog (name, body_part, target, equipment, difficulty, description, instructions)
       VALUES ($1, 'chest', 'chest', $2, 'beginner', 'A chest exercise.', $3)`,
      [name, equipment, JSON.stringify(instructions)]
    );
  }
  await client.end();
}

export default async function globalSetup() {
  if (process.env.E2E_BASE_URL) return undefined;

  let url;
  const drop = await createDatabase({ provide: (_, value) => (url = value) });
  if (!url) throw new Error("The browser tests need a Postgres server: set TEST_DATABASE_URL (or LOCAL_DATABASE_URL).");
  await seed(url);

  // Set before the app loads .env, which does not override these. No outside service gets a key.
  Object.assign(process.env, {
    NODE_ENV: "production",
    DATABASE_URL: url,
    JWT_SECRET: "test-secret-that-is-long-enough-to-sign-with",
    APP_ORIGIN: `http://localhost:${PORT}`,
    GEMINI_API_KEY: "",
  });
  const { default: app } = await import("../backend/src/app.js");
  const { default: pool } = await import("../backend/src/config/db.js");
  const server = await new Promise((resolve) => {
    const listening = app.listen(PORT, () => resolve(listening));
  });

  return async () => {
    server.closeAllConnections();
    server.close();
    await pool.end();
    await drop();
  };
}
