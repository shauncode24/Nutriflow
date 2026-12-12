ALTER TABLE sessions
  ADD CONSTRAINT sessions_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE workout_days
  ALTER COLUMN session_id SET NOT NULL,
  ADD CONSTRAINT workout_days_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE day_muscles
  ALTER COLUMN session_id SET NOT NULL,
  ALTER COLUMN day_id SET NOT NULL,
  ALTER COLUMN muscle SET NOT NULL,
  ADD CONSTRAINT day_muscles_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

-- Removing a day or exercise from a plan archives the exercise, so its logged sets survive.
ALTER TABLE exercises
  DROP CONSTRAINT exercises_day_id_fkey,
  ADD CONSTRAINT exercises_day_id_fkey FOREIGN KEY (day_id) REFERENCES workout_days(day_id) ON DELETE SET NULL,
  ALTER COLUMN session_id SET NOT NULL,
  ADD COLUMN external_id text,
  ADD COLUMN archived_at timestamptz,
  ALTER COLUMN instructions TYPE jsonb USING CASE
    WHEN instructions IS NULL THEN '[]'::jsonb
    WHEN instructions LIKE '{%' THEN to_jsonb(instructions::text[])
    ELSE jsonb_build_array(instructions)
  END,
  ALTER COLUMN instructions SET DEFAULT '[]',
  ALTER COLUMN instructions SET NOT NULL,
  ADD CONSTRAINT exercises_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE exercise_sets
  ALTER COLUMN exercise_id SET NOT NULL,
  ALTER COLUMN session_id SET NOT NULL,
  ADD CONSTRAINT exercise_sets_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

DELETE FROM workout_logs w WHERE NOT EXISTS (SELECT 1 FROM exercises e WHERE e.exercise_id = w.exercise_id);
UPDATE workout_logs w SET user_id = s.user_id FROM sessions s WHERE s.session_id = w.session_id AND w.user_id IS NULL;
ALTER TABLE workout_logs
  ALTER COLUMN log_date TYPE date USING COALESCE(NULLIF(log_date, '')::date, workout_date),
  ALTER COLUMN log_date SET NOT NULL,
  DROP COLUMN workout_date,
  ALTER COLUMN user_id SET NOT NULL,
  ADD CONSTRAINT workout_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  ADD CONSTRAINT workout_logs_session_id_fkey FOREIGN KEY (session_id) REFERENCES sessions(session_id) ON DELETE CASCADE,
  ADD CONSTRAINT workout_logs_exercise_id_fkey FOREIGN KEY (exercise_id) REFERENCES exercises(exercise_id) ON DELETE CASCADE;

CREATE INDEX sessions_user_idx ON sessions (user_id);
CREATE INDEX workout_days_session_idx ON workout_days (session_id);
CREATE INDEX workout_days_user_idx ON workout_days (user_id);
CREATE INDEX day_muscles_session_idx ON day_muscles (session_id);
CREATE INDEX day_muscles_day_idx ON day_muscles (day_id);
CREATE INDEX day_muscles_user_idx ON day_muscles (user_id);
CREATE INDEX exercises_session_idx ON exercises (session_id);
CREATE INDEX exercises_day_idx ON exercises (day_id);
CREATE INDEX exercises_muscle_idx ON exercises (muscle_id);
CREATE INDEX exercises_user_idx ON exercises (user_id);
CREATE INDEX exercise_sets_exercise_idx ON exercise_sets (exercise_id);
CREATE INDEX exercise_sets_session_idx ON exercise_sets (session_id);
CREATE INDEX exercise_sets_user_idx ON exercise_sets (user_id);
CREATE INDEX workout_logs_exercise_idx ON workout_logs (exercise_id);
CREATE INDEX workout_logs_user_idx ON workout_logs (user_id);
