-- PLAN.md Phase 5: named sets of foods that can be added in one step.
CREATE TABLE saved_meals (
  id serial PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- A template, so it keeps no nutrient figures: they are read from the food each time.
CREATE TABLE saved_meal_items (
  id serial PRIMARY KEY,
  saved_meal_id integer NOT NULL REFERENCES saved_meals(id) ON DELETE CASCADE,
  food_id integer NOT NULL REFERENCES foods(id) ON DELETE CASCADE,
  quantity numeric(8,2) NOT NULL CHECK (quantity > 0),
  unit text NOT NULL
);

CREATE INDEX saved_meals_user_idx ON saved_meals (user_id);
CREATE INDEX saved_meal_items_meal_idx ON saved_meal_items (saved_meal_id);
CREATE INDEX saved_meal_items_food_idx ON saved_meal_items (food_id);
