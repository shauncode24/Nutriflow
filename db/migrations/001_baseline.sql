-- The tables the app used before PLAN.md Phase 1, so existing data copies across unchanged.
CREATE TABLE login (
  id serial PRIMARY KEY,
  username varchar(50) NOT NULL UNIQUE,
  password_hash varchar(255) NOT NULL,
  created_at timestamp DEFAULT CURRENT_TIMESTAMP,
  email varchar(100),
  plans integer DEFAULT 1,
  current_tracker varchar(255) DEFAULT 1
);

CREATE TABLE individualmeals (
  id serial PRIMARY KEY,
  user_id integer REFERENCES login(id) ON DELETE CASCADE,
  meal_id integer,
  calories numeric,
  proteins numeric,
  fats numeric,
  carbs numeric,
  created_at timestamp DEFAULT now(),
  plan_name text
);

CREATE TABLE meals (
  id serial PRIMARY KEY,
  user_id integer REFERENCES login(id),
  plan_id integer,
  day text,
  meal_type text,
  food text NOT NULL,
  calories numeric(8,2) DEFAULT 0,
  fats numeric(8,2) DEFAULT 0,
  proteins numeric(8,2) DEFAULT 0,
  carbs numeric(8,2) DEFAULT 0,
  created_at timestamp DEFAULT CURRENT_TIMESTAMP,
  quantity integer,
  quantity_unit varchar(255)
);

CREATE TABLE sessions (
  session_id serial PRIMARY KEY,
  user_id integer NOT NULL,
  session_name varchar(100) NOT NULL,
  created_at timestamp DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE workout_days (
  day_id serial PRIMARY KEY,
  session_id integer REFERENCES sessions(session_id) ON DELETE CASCADE,
  user_id integer NOT NULL,
  day_name varchar(20) NOT NULL
);

CREATE TABLE day_muscles (
  muscle_id serial PRIMARY KEY,
  session_id integer REFERENCES sessions(session_id) ON DELETE CASCADE,
  day_id integer REFERENCES workout_days(day_id) ON DELETE CASCADE,
  user_id integer NOT NULL,
  muscle varchar(50)
);

CREATE TABLE exercises (
  exercise_id serial PRIMARY KEY,
  session_id integer REFERENCES sessions(session_id) ON DELETE CASCADE,
  day_id integer REFERENCES workout_days(day_id) ON DELETE CASCADE,
  muscle_id integer REFERENCES day_muscles(muscle_id) ON DELETE SET NULL,
  user_id integer NOT NULL,
  exercise_name varchar(100) NOT NULL,
  exercise_desc text,
  sets integer,
  part varchar(255),
  target varchar(255),
  instructions text
);

CREATE TABLE exercise_sets (
  reps_id serial PRIMARY KEY,
  exercise_id integer REFERENCES exercises(exercise_id) ON DELETE CASCADE,
  user_id integer NOT NULL,
  no_of_reps integer NOT NULL,
  session_id integer REFERENCES sessions(session_id) ON DELETE CASCADE
);

CREATE TABLE workout_logs (
  id serial PRIMARY KEY,
  session_id integer NOT NULL,
  workout_date date NOT NULL,
  day_name text NOT NULL,
  muscle text NOT NULL,
  exercise_id integer NOT NULL,
  set_number integer NOT NULL,
  weight numeric(6,2),
  reps integer,
  created_at timestamp DEFAULT now(),
  user_id integer,
  log_date varchar(255),
  CONSTRAINT unique_log UNIQUE (session_id, log_date, exercise_id, set_number)
);
