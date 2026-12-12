import pg from "pg";
import { env } from "./env.js";

// NUMERIC columns arrive as numbers, not strings.
pg.types.setTypeParser(1700, Number);

const pool = new pg.Pool({ connectionString: env.databaseUrl });

export default pool;
