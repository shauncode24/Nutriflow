import { fileURLToPath } from "node:url";
import { runner } from "node-pg-migrate";

export const migrate = (databaseUrl, count = Infinity) =>
  runner({
    databaseUrl,
    dir: fileURLToPath(new URL("../../migrations", import.meta.url)),
    migrationsTable: "pgmigrations",
    direction: "up",
    count,
    log: () => {},
  });
