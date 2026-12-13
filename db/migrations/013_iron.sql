-- PLAN.md Phase 5 "Complete my plate". The importer already kept iron among the
-- micronutrients, so it can be filled in without importing again. NULL means unknown.
ALTER TABLE foods ADD COLUMN iron_100g numeric(8,3), ADD COLUMN serving_iron numeric(8,3);

UPDATE foods SET iron_100g = (micros_100g ->> 'iron_mg')::numeric WHERE micros_100g ? 'iron_mg';
UPDATE foods SET serving_iron = iron_100g * serving_grams / 100 WHERE serving_kcal IS NOT NULL;

ALTER TABLE diary_entries ADD COLUMN iron numeric(8,3);
