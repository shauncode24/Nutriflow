-- PLAN.md Phase 5: what the calorie and macro targets are worked out from.
CREATE TABLE profiles (
  user_id integer PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  sex text NOT NULL CHECK (sex IN ('female', 'male')),
  age integer NOT NULL CHECK (age BETWEEN 18 AND 100),
  height_cm numeric(5,1) NOT NULL CHECK (height_cm BETWEEN 100 AND 250),
  weight_kg numeric(5,2) NOT NULL CHECK (weight_kg BETWEEN 30 AND 300),
  activity text NOT NULL CHECK (activity IN ('sedentary', 'light', 'moderate', 'active', 'very_active')),
  goal text NOT NULL CHECK (goal IN ('lose', 'maintain', 'gain')),
  updated_at timestamptz NOT NULL DEFAULT now()
);
