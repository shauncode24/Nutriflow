-- PLAN.md Phase 5 "My katori": how much a person's own bowl and roti weigh.
CREATE TABLE user_portions (
  user_id integer PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  bowl_grams numeric(6,1) CHECK (bowl_grams BETWEEN 50 AND 600),
  roti_grams numeric(6,1) CHECK (roti_grams BETWEEN 15 AND 150)
);
