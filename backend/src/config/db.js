import pg from "pg";
import { env } from "./env.js";

// NUMERIC columns arrive as numbers, not strings.
pg.types.setTypeParser(1700, Number);

// Timeouts so a request fails, and does not hang, while the database is unreachable. query_timeout is
// kept on this side because Neon's pooled connection refuses a statement_timeout set at connection.
const pool = new pg.Pool({
  connectionString: env.databaseUrl,
  connectionTimeoutMillis: 10000,
  query_timeout: 15000,
});

// Without this, a dropped idle connection (Neon does that) would crash the process.
pool.on("error", (error) => console.error("Database connection error:", error.message));

export default pool;
