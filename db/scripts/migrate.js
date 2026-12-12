// npm run db:migrate
import { env } from "../../backend/src/config/env.js";
import { migrate } from "./lib/migrate.js";

const applied = await migrate(env.directDatabaseUrl);
console.log(applied.length ? `Applied: ${applied.map((m) => m.name).join(", ")}` : "Already up to date.");
