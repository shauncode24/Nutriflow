-- One person's "Looks wrong" hides a food from them only. foods.reported_at, which hides it from
-- everyone, is now set once several people have reported it. Foods already hidden stay hidden.
CREATE TABLE food_reports (
  food_id integer NOT NULL REFERENCES foods(id) ON DELETE CASCADE,
  user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (food_id, user_id)
);

CREATE INDEX food_reports_user_idx ON food_reports (user_id);
