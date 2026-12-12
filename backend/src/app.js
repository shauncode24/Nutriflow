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

const app = express();
app.use(helmet());
app.use(cors({ origin: env.appOrigin, credentials: true }));
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

app.use("/api", authRoutes, foodRoutes, mealRoutes, insightRoutes, workoutRoutes);
app.use(notFound);
app.use(errorHandler);

export default app;
