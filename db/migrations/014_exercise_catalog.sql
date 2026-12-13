-- The exercises the workout planner offers, loaded by `npm run db:import-exercises`.
-- Separate from "exercises", which holds the ones people have added to their plans.
CREATE TABLE exercise_catalog (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL UNIQUE,
  body_part text NOT NULL,
  target text NOT NULL,
  equipment text NOT NULL,
  difficulty text NOT NULL,
  description text NOT NULL,
  instructions jsonb NOT NULL
);

CREATE INDEX exercise_catalog_body_part_idx ON exercise_catalog (body_part);
