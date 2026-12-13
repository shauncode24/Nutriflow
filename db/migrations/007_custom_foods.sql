-- PLAN.md Phase 5: foods a person adds for themselves. created_by stays "who added it"
-- (AI foods have one but are shared); owner_id is "only this person may see it".
ALTER TABLE foods
  ADD COLUMN owner_id integer REFERENCES users(id) ON DELETE CASCADE,
  -- Whether the owner typed the figures per serving or per 100 g.
  ADD COLUMN entered_basis text CHECK (entered_basis IN ('serving', '100g')),
  DROP CONSTRAINT foods_status_check,
  ADD CONSTRAINT foods_status_check CHECK (status IN ('verified', 'ai_estimate', 'custom')),
  ADD CONSTRAINT foods_owner_check CHECK ((status = 'custom') = (owner_id IS NOT NULL)),
  -- A serving of unknown weight has no per-100 g figures.
  ALTER COLUMN kcal_100g DROP NOT NULL,
  ALTER COLUMN protein_100g DROP NOT NULL,
  ALTER COLUMN carbs_100g DROP NOT NULL,
  ALTER COLUMN fat_100g DROP NOT NULL,
  ADD CONSTRAINT foods_per_100g_check CHECK (
    owner_id IS NOT NULL OR num_nulls(kcal_100g, protein_100g, carbs_100g, fat_100g) = 0
  );

CREATE INDEX foods_owner_idx ON foods (owner_id) WHERE owner_id IS NOT NULL;
