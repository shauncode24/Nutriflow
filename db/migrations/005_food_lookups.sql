-- PLAN.md 3.1a: foods added on demand, reports, and the record of what was looked up.
ALTER TABLE foods
  ADD COLUMN normalized_name text,
  ADD COLUMN status text NOT NULL DEFAULT 'verified' CHECK (status IN ('verified', 'ai_estimate')),
  ADD COLUMN created_by integer REFERENCES users(id) ON DELETE SET NULL,
  ADD COLUMN created_at timestamptz NOT NULL DEFAULT now(),
  -- Wording people used for this food. Kept apart from aliases, which the importer rewrites.
  ADD COLUMN user_aliases text[] NOT NULL DEFAULT '{}',
  -- Set by "Looks wrong". Hidden from search until someone reviews it and clears these.
  ADD COLUMN reported_at timestamptz,
  ADD COLUMN reported_by integer REFERENCES users(id) ON DELETE SET NULL;

-- Stops two people adding the same food at once. Imported names are checked before the AI is asked.
CREATE UNIQUE INDEX foods_ai_name_idx ON foods (normalized_name) WHERE status = 'ai_estimate';

CREATE TABLE food_lookups (
  id serial PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  query text NOT NULL,
  outcome text NOT NULL CHECK (outcome IN ('pending', 'found', 'rejected', 'failed')),
  reason text,
  food_id integer REFERENCES foods(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX food_lookups_user_idx ON food_lookups (user_id, created_at);
CREATE INDEX food_lookups_query_idx ON food_lookups (query) WHERE outcome = 'rejected';
