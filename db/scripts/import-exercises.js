// npm run db:import-exercises
// Replaces the exercise_catalog table with db/seeds/exercises.json. Safe to run again.
// Saved workouts keep their own copy of each exercise, so they do not change.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { env } from "../../backend/src/config/env.js";

const FIELDS = ["name", "bodyPart", "target", "equipment", "difficulty", "description"];

const file = fileURLToPath(new URL("../seeds/exercises.json", import.meta.url));
const entries = JSON.parse(readFileSync(file, "utf8"));

// Entries marked unclear have only a name. Of repeated names, the first is kept.
const byName = new Map();
let incomplete = 0;
let repeated = 0;
for (const entry of entries) {
  const complete =
    FIELDS.every((field) => typeof entry[field] === "string" && entry[field].trim()) &&
    Array.isArray(entry.instructions) &&
    entry.instructions.length > 0;
  if (!complete) incomplete++;
  else if (byName.has(entry.name.toLowerCase())) repeated++;
  else byName.set(entry.name.toLowerCase(), entry);
}

const client = new pg.Client({ connectionString: env.directDatabaseUrl });
await client.connect();
try {
  // In one transaction, so the planner never sees an empty list and a failure changes nothing.
  await client.query("BEGIN");
  await client.query("DELETE FROM exercise_catalog");
  await client.query(
    `INSERT INTO exercise_catalog (name, body_part, target, equipment, difficulty, description, instructions)
     SELECT name, "bodyPart", target, equipment, difficulty, description, instructions
     FROM jsonb_to_recordset($1) AS entry
       (name text, "bodyPart" text, target text, equipment text, difficulty text, description text, instructions jsonb)`,
    [JSON.stringify([...byName.values()])]
  );
  await client.query("COMMIT");
  console.log(`Imported ${byName.size} exercises. Skipped ${incomplete} incomplete and ${repeated} repeated.`);
} finally {
  await client.end();
}
