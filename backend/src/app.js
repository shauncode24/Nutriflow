import express from "express";
import cors from "cors";

import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import foodRoutes from "./routes/foodRoutes.js";
import mealRoutes from "./routes/mealRoutes.js";
import insightRoutes from "./routes/insightRoutes.js";
import workoutRoutes from "./routes/workoutRoutes.js";

const app = express();
app.use(cors());
app.use(express.json());

app.use(
  "/api",
  authRoutes,
  userRoutes,
  foodRoutes,
  mealRoutes,
  insightRoutes,
  workoutRoutes
);

export default app;
