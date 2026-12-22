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
// A short secret can be guessed, and with it anyone's sign-in can be forged.
if (Buffer.byteLength(process.env.JWT_SECRET) < 32) {
  console.error("JWT_SECRET must be at least 32 bytes long.");
  process.exit(1);
}

const geminiModel = process.env.GEMINI_MODEL || "gemini-3.5-flash";

export const env = Object.freeze({
  isProduction: process.env.NODE_ENV === "production",
  isTest: process.env.NODE_ENV === "test",
  // How many proxies sit in front of the app. Rate limits need the caller's own address.
  trustProxy: Number(process.env.TRUST_PROXY) || 0,
  port: Number(process.env.PORT) || 5000,
  databaseUrl: process.env.DATABASE_URL,
  // Unpooled connection, used by the scripts in db/.
  directDatabaseUrl: process.env.DIRECT_DATABASE_URL || process.env.DATABASE_URL,
  localDatabaseUrl: process.env.LOCAL_DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET,
  appOrigin: process.env.APP_ORIGIN || "http://localhost:3000",
  geminiApiKey: process.env.GEMINI_API_KEY,
  geminiModel,
  // Defaults to whichever of the two Flash models is not the main one.
  geminiFallbackModel:
    process.env.GEMINI_FALLBACK_MODEL || (geminiModel === "gemini-3.5-flash" ? "gemini-3.8-flash" : "gemini-3.5-flash"),
});
