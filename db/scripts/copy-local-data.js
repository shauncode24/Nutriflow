// npm run db:copy-local
// One-time copy from LOCAL_DATABASE_URL into an empty database. Only reads from the source.
import pg from "pg";
import { env } from "../../backend/src/config/env.js";
import { migrate } from "./lib/migrate.js";

// Keep dates and timestamps as text so no time zone conversion happens on the way through.
for (const type of [1082, 1114, 1184]) pg.types.setTypeParser(type, (value) => value);

// Parents before children, with each table's ID column.
const TABLES = [
  ["login", "id"],
  ["individualmeals", "id"],
  ["meals", "id"],
  ["sessions", "session_id"],
  ["workout_days", "day_id"],
  ["day_muscles", "muscle_id"],
  ["exercises", "exercise_id"],
  ["exercise_sets", "reps_id"],
  ["workout_logs", "id"],
];

function fail(message) {
  console.error(message);
  process.exit(1);
}

if (!env.localDatabaseUrl) fail("Set LOCAL_DATABASE_URL in .env first.");
if (env.localDatabaseUrl === env.directDatabaseUrl) fail("Source and target are the same database.");

const source = new pg.Client({ connectionString: env.localDatabaseUrl });
const target = new pg.Client({ connectionString: env.directDatabaseUrl });
await source.connect();
await target.connect();

try {
  const { rows: tracked } = await target.query("SELECT to_regclass('public.pgmigrations') AS t");
  const applied = tracked[0].t
    ? (await target.query("SELECT count(*)::int AS n FROM pgmigrations")).rows[0].n
    : 0;
  if (applied > 1) fail("The target is already migrated past the baseline. Nothing copied.");
  if (applied === 0) await migrate(env.directDatabaseUrl, 1);

  await target.query("BEGIN");
  for (const [table, idColumn] of TABLES) {
    const existing = await target.query(`SELECT count(*)::int AS n FROM ${table}`);
    if (existing.rows[0].n > 0) throw new Error(`Target table ${table} is not empty.`);

    const { rows, fields } = await source.query(`SELECT * FROM ${table} ORDER BY ${idColumn}`);
    const columns = fields.map((field) => `"${field.name}"`).join(", ");
    const placeholders = fields.map((_, i) => `$${i + 1}`).join(", ");
    for (const row of rows) {
      await target.query(
        `INSERT INTO ${table} (${columns}) VALUES (${placeholders})`,
        fields.map((field) => row[field.name])
      );
    }
    await target.query(
      `SELECT setval(pg_get_serial_sequence($1, $2), COALESCE(MAX(${idColumn}), 0) + 1, false) FROM ${table}`,
      [table, idColumn]
    );

    const copied = (await target.query(`SELECT count(*)::int AS n FROM ${table}`)).rows[0].n;
    if (copied !== rows.length) throw new Error(`${table}: copied ${copied} of ${rows.length} rows.`);
    console.log(`${table}: ${copied} rows`);
  }
  await target.query("COMMIT");
} catch (error) {
  await target.query("ROLLBACK").catch(() => {});
  fail(`Copy failed, nothing was written: ${error.message}`);
} finally {
  await source.end();
  await target.end();
}

await migrate(env.directDatabaseUrl);
console.log("Copy complete and schema up to date.");
