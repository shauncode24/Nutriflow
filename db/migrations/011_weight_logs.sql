-- PLAN.md Phase 5: body weight over time, one figure a day.
CREATE TABLE weight_logs (
  id serial PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  log_date date NOT NULL,
  weight_kg numeric(5,2) NOT NULL CHECK (weight_kg BETWEEN 30 AND 300),
  UNIQUE (user_id, log_date)
);
