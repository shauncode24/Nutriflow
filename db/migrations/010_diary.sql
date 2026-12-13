-- PLAN.md Phase 5: what was actually eaten. Each entry keeps its own nutrient figures.
CREATE TABLE diary_entries (
  id serial PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  entry_date date NOT NULL,
  meal_type text NOT NULL CHECK (meal_type IN ('Breakfast', 'Lunch', 'Dinner', 'Snack')),
  food_id integer REFERENCES foods(id) ON DELETE SET NULL,
  food text NOT NULL,
  quantity numeric(8,2) NOT NULL CHECK (quantity > 0),
  quantity_unit text NOT NULL,
  calories numeric(8,2) NOT NULL,
  proteins numeric(8,2) NOT NULL,
  carbs numeric(8,2) NOT NULL,
  fats numeric(8,2) NOT NULL,
  fibre numeric(8,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX diary_entries_day_idx ON diary_entries (user_id, entry_date);
CREATE INDEX diary_entries_food_idx ON diary_entries (food_id);
