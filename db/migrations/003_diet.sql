ALTER TABLE login RENAME TO users;
ALTER SEQUENCE login_id_seq RENAME TO users_id_seq;
ALTER TABLE users RENAME CONSTRAINT login_pkey TO users_pkey;
ALTER TABLE users RENAME CONSTRAINT login_username_key TO users_username_key;
ALTER TABLE users DROP COLUMN plans, DROP COLUMN current_tracker;

ALTER TABLE individualmeals RENAME TO meal_plans;
ALTER SEQUENCE individualmeals_id_seq RENAME TO meal_plans_id_seq;
ALTER TABLE meal_plans RENAME CONSTRAINT individualmeals_pkey TO meal_plans_pkey;
ALTER TABLE meals RENAME TO meal_items;
ALTER SEQUENCE meals_id_seq RENAME TO meal_items_id_seq;
ALTER TABLE meal_items RENAME CONSTRAINT meals_pkey TO meal_items_pkey;

-- plan_id used to be a per-user counter. Point it at the plan's own ID instead.
DELETE FROM meal_items m WHERE NOT EXISTS
  (SELECT 1 FROM meal_plans p WHERE p.user_id = m.user_id AND p.meal_id = m.plan_id);
UPDATE meal_items m SET plan_id = p.id
  FROM meal_plans p WHERE p.user_id = m.user_id AND p.meal_id = m.plan_id;

UPDATE meal_plans SET plan_name = 'Untitled plan' WHERE plan_name IS NULL OR trim(plan_name) = '';
ALTER TABLE meal_plans
  DROP COLUMN meal_id, DROP COLUMN calories, DROP COLUMN proteins, DROP COLUMN fats, DROP COLUMN carbs,
  ALTER COLUMN user_id SET NOT NULL,
  ALTER COLUMN plan_name SET NOT NULL,
  ALTER COLUMN created_at SET NOT NULL;

ALTER TABLE meal_items
  DROP COLUMN user_id, DROP COLUMN day,
  ADD COLUMN food_id integer REFERENCES foods(id) ON DELETE SET NULL,
  ALTER COLUMN plan_id SET NOT NULL,
  ADD CONSTRAINT meal_items_plan_id_fkey FOREIGN KEY (plan_id) REFERENCES meal_plans(id) ON DELETE CASCADE,
  ALTER COLUMN meal_type SET NOT NULL,
  ADD CONSTRAINT meal_items_meal_type_check CHECK (meal_type IN ('Breakfast', 'Lunch', 'Dinner', 'Snack')),
  ALTER COLUMN quantity TYPE numeric(8,2),
  ALTER COLUMN quantity SET NOT NULL,
  ADD CONSTRAINT meal_items_quantity_check CHECK (quantity > 0),
  ALTER COLUMN quantity_unit SET NOT NULL,
  ALTER COLUMN calories SET NOT NULL,
  ALTER COLUMN proteins SET NOT NULL,
  ALTER COLUMN carbs SET NOT NULL,
  ALTER COLUMN fats SET NOT NULL;

CREATE INDEX meal_plans_user_idx ON meal_plans (user_id);
CREATE INDEX meal_items_plan_idx ON meal_items (plan_id);
CREATE INDEX meal_items_food_idx ON meal_items (food_id);

CREATE VIEW meal_plan_totals AS
SELECT p.id, p.user_id, p.plan_name, p.created_at,
       COALESCE(SUM(i.calories), 0)::numeric(10,2) AS calories,
       COALESCE(SUM(i.proteins), 0)::numeric(10,2) AS proteins,
       COALESCE(SUM(i.carbs), 0)::numeric(10,2) AS carbs,
       COALESCE(SUM(i.fats), 0)::numeric(10,2) AS fats
FROM meal_plans p LEFT JOIN meal_items i ON i.plan_id = p.id
GROUP BY p.id;
