// npm run db:review-reports                  lists reported foods
// npm run db:review-reports -- --restore 12  shows the food to everyone again
// npm run db:review-reports -- --hide 12     hides it from everyone
import pg from "pg";
import { env } from "../../backend/src/config/env.js";

const [action, argument] = process.argv.slice(2);
const id = Number(argument);
if (action && (!["--restore", "--hide"].includes(action) || !Number.isInteger(id))) {
  console.error("Use --restore <id> or --hide <id>, or no arguments to list.");
  process.exit(1);
}

const client = new pg.Client({ connectionString: env.directDatabaseUrl });
await client.connect();
try {
  if (action === "--restore") {
    await client.query("DELETE FROM food_reports WHERE food_id = $1", [id]);
    const { rowCount } = await client.query("UPDATE foods SET reported_at = NULL, reported_by = NULL WHERE id = $1", [id]);
    console.log(rowCount ? `Food ${id} restored.` : `No food ${id}.`);
  } else if (action === "--hide") {
    const { rowCount } = await client.query("UPDATE foods SET reported_at = COALESCE(reported_at, now()) WHERE id = $1", [id]);
    console.log(rowCount ? `Food ${id} hidden.` : `No food ${id}.`);
  } else {
    const { rows } = await client.query(
      `SELECT f.id, f.name, f.kcal_100g::float AS kcal_100g, count(r.user_id)::int AS reports,
         f.reported_at IS NOT NULL AS hidden
       FROM foods f LEFT JOIN food_reports r ON r.food_id = f.id
       GROUP BY f.id HAVING f.reported_at IS NOT NULL OR count(r.user_id) > 0
       ORDER BY count(r.user_id) DESC, f.name`
    );
    if (rows.length) console.table(rows);
    else console.log("No reported foods.");
  }
} finally {
  await client.end();
}
