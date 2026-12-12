CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE foods (
  id serial PRIMARY KEY,
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  source text NOT NULL,
  -- Lower-case names taken from the food's own name, then hand-picked ones that should rank first.
  aliases text[] NOT NULL DEFAULT '{}',
  top_aliases text[] NOT NULL DEFAULT '{}',
  search_text text NOT NULL,
  kcal_100g numeric(8,2) NOT NULL,
  protein_100g numeric(8,2) NOT NULL,
  carbs_100g numeric(8,2) NOT NULL,
  fat_100g numeric(8,2) NOT NULL,
  fibre_100g numeric(8,2) NOT NULL DEFAULT 0,
  micros_100g jsonb NOT NULL DEFAULT '{}',
  serving_unit text,
  serving_grams numeric(8,2),
  serving_kcal numeric(8,2),
  serving_protein numeric(8,2),
  serving_carbs numeric(8,2),
  serving_fat numeric(8,2),
  serving_fibre numeric(8,2),
  is_estimated boolean NOT NULL DEFAULT false,
  estimate_note text,
  -- True where grams would mislead (for example a batter listed without its water).
  default_to_serving boolean NOT NULL DEFAULT false
);

CREATE INDEX foods_search_idx ON foods USING gin (search_text gin_trgm_ops);
