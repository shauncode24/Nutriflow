-- AI insights, kept until the plan's foods change (PLAN.md 3.2).
ALTER TABLE meal_plans ADD COLUMN insights jsonb, ADD COLUMN insights_hash text;

-- ExerciseDB answers, so a slow or failing service does not block the planner (PLAN.md 3.3).
CREATE TABLE exercise_cache (
  body_part text PRIMARY KEY,
  data jsonb NOT NULL,
  fetched_at timestamptz NOT NULL DEFAULT now()
);
