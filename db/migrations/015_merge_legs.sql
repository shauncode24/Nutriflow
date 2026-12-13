-- "upper legs" and "lower legs" became one body part, "legs".
UPDATE exercise_catalog SET body_part = 'legs' WHERE body_part IN ('upper legs', 'lower legs');

-- A day that had both keeps one "legs" entry, with the exercises of both.
WITH merged AS (
  SELECT muscle_id, min(muscle_id) OVER (PARTITION BY day_id) AS kept_id
  FROM day_muscles WHERE muscle IN ('upper legs', 'lower legs', 'legs')
)
UPDATE exercises e SET muscle_id = m.kept_id
FROM merged m WHERE e.muscle_id = m.muscle_id AND m.muscle_id <> m.kept_id;

DELETE FROM day_muscles
WHERE muscle IN ('upper legs', 'lower legs', 'legs') AND muscle_id NOT IN (
  SELECT min(muscle_id) FROM day_muscles WHERE muscle IN ('upper legs', 'lower legs', 'legs') GROUP BY day_id
);

UPDATE day_muscles SET muscle = 'legs' WHERE muscle IN ('upper legs', 'lower legs');
UPDATE exercises SET part = 'legs' WHERE part IN ('upper legs', 'lower legs');
UPDATE workout_logs SET muscle = 'legs' WHERE muscle IN ('upper legs', 'lower legs');
