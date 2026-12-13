import { env } from "./config/env.js";
import app from "./app.js";
import pool from "./config/db.js";

// As in errorHandler, only the stack is logged: whole error objects can carry keys.
for (const event of ["uncaughtException", "unhandledRejection"]) {
  process.on(event, (error) => {
    console.error(`${new Date().toISOString()} ${event}:`, error?.stack || error?.message || String(error));
    process.exit(1);
  });
}

const server = app.listen(env.port, () => {
  console.log(`API listening on http://localhost:${env.port}/api`);
});

// Hosts send SIGTERM on every deploy: finish the requests in progress, then leave.
process.on("SIGTERM", () => {
  server.close(() => pool.end().then(() => process.exit(0)));
  setTimeout(() => process.exit(0), 10000).unref();
});
