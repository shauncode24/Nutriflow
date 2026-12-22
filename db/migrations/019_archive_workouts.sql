-- Deleting a workout hides it, so the sets logged in it stay in progress and personal records.
ALTER TABLE sessions ADD COLUMN archived_at timestamptz;
