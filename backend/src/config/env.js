// The only file that reads process.env. Values come from the .env at the repository root.
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

dotenv.config({
  path: fileURLToPath(new URL("../../../.env", import.meta.url)),
  quiet: true,
});

const missing = ["DATABASE_URL", "JWT_SECRET"].filter((name) => !process.env[name]);
if (missing.length > 0) {
  console.error(
    `Missing environment value(s): ${missing.join(", ")}. Copy .env.example to .env at the repository root and fill them in.`
  );
  process.exit(1);
}

export const env = Object.freeze({
  port: Number(process.env.PORT) || 5000,
  databaseUrl: process.env.DATABASE_URL,
  // Unpooled connection, used by the scripts in db/.
  directDatabaseUrl: process.env.DIRECT_DATABASE_URL || process.env.DATABASE_URL,
  localDatabaseUrl: process.env.LOCAL_DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET,
  appOrigin: process.env.APP_ORIGIN || "http://localhost:3000",
  geminiApiKey: process.env.GEMINI_API_KEY,
  geminiModel: process.env.GEMINI_MODEL || "gemini-3.8-flash",
  geminiFallbackModel: process.env.GEMINI_FALLBACK_MODEL || "gemini-3.5-flash",
  rapidApiKey: process.env.RAPIDAPI_KEY,
});
