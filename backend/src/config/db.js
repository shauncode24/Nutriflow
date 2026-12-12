import pg from "pg";
import { env } from "./env.js";

// NUMERIC columns arrive as numbers, not strings.
pg.types.setTypeParser(1700, Number);

const pool = new pg.Pool({ connectionString: env.databaseUrl });

// Without this, a dropped idle connection (Neon does that) would crash the process.
pool.on("error", (error) => console.error("Database connection error:", error.message));

export default pool;
