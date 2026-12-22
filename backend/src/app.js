import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";

import { env } from "./config/env.js";
import { errorHandler, notFound } from "./middleware/errors.js";
import authRoutes from "./routes/authRoutes.js";
import foodRoutes from "./routes/foodRoutes.js";
import mealRoutes from "./routes/mealRoutes.js";
import insightRoutes from "./routes/insightRoutes.js";
import workoutRoutes from "./routes/workoutRoutes.js";
import customFoodRoutes from "./routes/customFoodRoutes.js";
import savedMealRoutes from "./routes/savedMealRoutes.js";
import profileRoutes from "./routes/profileRoutes.js";
import diaryRoutes from "./routes/diaryRoutes.js";
import progressRoutes from "./routes/progressRoutes.js";
import portionRoutes from "./routes/portionRoutes.js";
import suggestionRoutes from "./routes/suggestionRoutes.js";

const app = express();
app.set("trust proxy", env.trustProxy);
// Icons, photos and exercise images come from other sites, so any HTTPS image is allowed.
app.use(helmet({ contentSecurityPolicy: { directives: { "img-src": ["'self'", "data:", "https:"] } } }));
app.use(cors({ origin: env.appOrigin, credentials: true }));
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

// One line a request: no query string, body or user, so nothing typed or secret is kept.
if (!env.isTest) {
  app.use("/api", (req, res, next) => {
    const started = Date.now();
    const path = req.originalUrl.split("?")[0];
    res.on("finish", () => {
      if (path === "/api/health") return;
      console.log(`${new Date().toISOString()} ${req.method} ${path} ${res.statusCode} ${Date.now() - started}ms`);
    });
    next();
  });
}

// For the host's health check. It leaves the database alone, so checks do not keep Neon awake.
app.get("/api/health", (req, res) => res.json({ ok: true }));
app.use("/api", authRoutes, foodRoutes, mealRoutes, insightRoutes, workoutRoutes);
app.use("/api", customFoodRoutes, savedMealRoutes, profileRoutes, diaryRoutes, progressRoutes, portionRoutes, suggestionRoutes);
// In production this server also serves the built frontend, so both share one origin.
const dist = fileURLToPath(new URL("../../frontend/dist", import.meta.url));
if (env.isProduction && existsSync(dist)) {
  // Built asset names contain a hash of their content, so they never change.
  app.use("/assets", express.static(`${dist}/assets`, { immutable: true, maxAge: "1y", fallthrough: false }));
  app.use(express.static(dist, { index: false }));
  // Every other page address is handled by the router in the browser.
  app.use((req, res, next) => {
    if (req.method !== "GET" || req.path.startsWith("/api/")) return next();
    res.sendFile("index.html", { root: dist });
  });
}

app.use(notFound);
app.use(errorHandler);

export default app;
