// Every read of the foods table goes through here, so that one person's own foods never reach another.
import pool from "../config/db.js";
import { getPortions, withPortion } from "./portions.js";

export const normalise = (value) => value.trim().toLowerCase().replace(/\s+/g, " ");

const COLUMNS = `id, name, serving_unit, serving_grams, serving_kcal, serving_protein, serving_carbs, serving_fat,
  kcal_100g, protein_100g, carbs_100g, fat_100g, fibre_100g, serving_fibre, iron_100g, serving_iron,
  is_estimated, owner_id`;
// Shared foods, and the ones belonging to the user in this parameter.
const visibleTo = (parameter) => `(owner_id IS NULL OR owner_id = ${parameter})`;
// The importer's names, plus wording people have used since.
const ALL_NAMES = "(search_text || ' | ' || array_to_string(known_aliases, ' | '))";
// The foods table, with known_aliases: the shared wording and this user's own.
const foodsKnownTo = (parameter) => `(SELECT f.*, f.user_aliases || ARRAY(SELECT a.alias FROM user_food_aliases a
  WHERE a.food_id = f.id AND a.user_id = ${parameter}) AS known_aliases FROM foods f) AS foods`;
const notReportedBy = (parameter) =>
  `NOT EXISTS (SELECT 1 FROM food_reports r WHERE r.food_id = foods.id AND r.user_id = ${parameter})`;

// A food is hidden from everyone once this many people have reported it.
export const REPORTS_TO_HIDE = 3;

// What the browser sees. Where a food came from stays on the server.
export const toPublicFood = (row) => {
  const hasServing = Boolean(row.serving_unit) && row.serving_kcal !== null;
  return {
    id: row.id,
    name: row.name,
    isEstimated: row.is_estimated,
    isCustom: Boolean(row.owner_id),
    servingUnit: hasServing ? row.serving_unit : null,
    servingGrams: row.serving_grams,
    serving: hasServing
      ? {
          calories: row.serving_kcal,
          proteins: row.serving_protein,
          carbs: row.serving_carbs,
          fats: row.serving_fat,
          fibre: row.serving_fibre ?? 0,
          iron: row.serving_iron ?? null,
        }
      : null,
    // A food of the person's own may have a serving of unknown weight.
    per100g:
      row.kcal_100g === null
        ? null
        : {
            calories: row.kcal_100g,
            proteins: row.protein_100g,
            carbs: row.carbs_100g,
            fats: row.fat_100g,
            fibre: row.fibre_100g ?? 0,
            iron: row.iron_100g ?? null,
          },
  };
};

// Best matches first: hand-picked alias, exact name, verified, name starting with the word, whole word, similarity.
export async function searchFoods(userId, query, limit = 10) {
  const q = normalise(query);
  if (q.length < 2) return [];
  const literal = q.replace(/[\\%_]/g, "\\$&");

  const { rows } = await pool.query(
    `SELECT ${COLUMNS}
     FROM ${foodsKnownTo("$4")}
     -- 0.4 is loose enough to forgive a typo such as "panner".
     WHERE reported_at IS NULL AND ${notReportedBy("$4")} AND ${visibleTo("$4")}
       AND (${ALL_NAMES} LIKE '%' || $2 || '%' OR word_similarity($1, ${ALL_NAMES}) >= 0.4)
     ORDER BY
       (owner_id IS NOT NULL AND lower(name) = $1) DESC,
       ($1 = ANY(top_aliases)) DESC,
       ($1 = ANY(aliases || known_aliases) OR $1 = lower(name)) DESC,
       (owner_id IS NOT NULL) DESC,
       (status = 'verified') DESC,
       EXISTS (SELECT 1 FROM unnest(aliases) a WHERE a LIKE $2 || ' %') DESC,
       (' ' || search_text || ' ' LIKE '% ' || $2 || ' %') DESC,
       word_similarity($1, ${ALL_NAMES}) DESC,
       length(name),
       name
     LIMIT $3`,
    [q, literal, limit, userId]
  );
  const portions = await getPortions(userId);
  return rows.map((row) => withPortion(row, portions));
}

// An exact name or alias, or a food whose names hold every word typed. Fuzzy matches do not count.
export async function findConfidentMatch(userId, query) {
  const q = normalise(query);
  const words = q.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  if (words.length === 0) return null;

  const { rows } = await pool.query(
    `SELECT ${COLUMNS}
     FROM ${foodsKnownTo("$3")}
     WHERE reported_at IS NULL AND ${notReportedBy("$3")} AND ${visibleTo("$3")} AND (
       lower(name) = $1 OR $1 = ANY(aliases || top_aliases || known_aliases)
       OR (SELECT bool_and(' ' || regexp_replace(lower(${ALL_NAMES}), '[^[:alnum:]]+', ' ', 'g') || ' ' LIKE '% ' || w || ' %')
           FROM unnest($2::text[]) w)
     )
     ORDER BY
       (owner_id IS NOT NULL AND lower(name) = $1) DESC,
       ($1 = ANY(top_aliases)) DESC,
       ($1 = ANY(aliases || known_aliases) OR $1 = lower(name)) DESC,
       (owner_id IS NOT NULL) DESC,
       (status = 'verified') DESC,
       length(name),
       name
     LIMIT 1`,
    [q, words, userId]
  );
  return rows[0] ? withPortion(rows[0], await getPortions(userId)) : null;
}

// A shared food already known by one of these names, hidden or not. The first name given wins.
export async function findByNames(names) {
  const { rows } = await pool.query(
    `SELECT ${COLUMNS}, reported_at
     FROM foods, unnest($1::text[]) WITH ORDINALITY AS wanted(value, position)
     WHERE owner_id IS NULL AND (lower(name) = value OR value = ANY(aliases || top_aliases || user_aliases))
     ORDER BY position, (status = 'verified') DESC, length(name)
     LIMIT 1`,
    [names]
  );
  return rows[0] ?? null;
}

// Remembered for this user. It becomes shared once a second person has used the same wording.
export async function addUserAlias(userId, foodId, alias) {
  await pool.query(
    `INSERT INTO user_food_aliases (user_id, food_id, alias)
     SELECT $1, id, $3::text FROM foods
     WHERE id = $2 AND lower(name) <> $3::text AND NOT ($3::text = ANY(aliases || top_aliases || user_aliases))
     ON CONFLICT DO NOTHING`,
    [userId, foodId, alias]
  );
  await pool.query(
    `UPDATE foods SET user_aliases = user_aliases || $2::text
     WHERE id = $1 AND NOT ($2::text = ANY(user_aliases))
       AND (SELECT count(*) FROM user_food_aliases WHERE food_id = $1 AND alias = $2::text) >= 2`,
    [foodId, alias]
  );
}

export async function hasReported(userId, foodId) {
  const { rowCount } = await pool.query("SELECT 1 FROM food_reports WHERE user_id = $1 AND food_id = $2", [
    userId,
    foodId,
  ]);
  return rowCount > 0;
}

// Only shared estimates can be reported. Returns false for any other food.
export async function reportFood(userId, foodId) {
  const food = await pool.query("SELECT 1 FROM foods WHERE id = $1 AND is_estimated AND owner_id IS NULL", [foodId]);
  if (food.rowCount === 0) return false;
  await pool.query("INSERT INTO food_reports (food_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING", [
    foodId,
    userId,
  ]);
  await pool.query(
    `UPDATE foods SET reported_at = now(), reported_by = $2
     WHERE id = $1 AND reported_at IS NULL AND (SELECT count(*) FROM food_reports WHERE food_id = $1) >= $3`,
    [foodId, userId, REPORTS_TO_HIDE]
  );
  return true;
}

// The foods with these IDs that this user may see, keyed by ID, in their own portion sizes.
export async function getFoods(userId, ids, db = pool) {
  const wanted = ids.filter((id) => id !== null);
  const sql = `SELECT ${COLUMNS} FROM foods WHERE id = ANY($1::int[]) AND ${visibleTo("$2")}`;
  const { rows } = await db.query(sql, [wanted, userId]);
  const portions = await getPortions(userId, db);
  return new Map(rows.map((row) => [row.id, withPortion(row, portions)]));
}

// Condiments and baby food are no help in filling a plate.
const NOT_A_DISH_UNIT = ["tablespoon", "teaspoon", "jar", "glass jar", "ml", "gm", "half-pints", "box"];
const NOT_A_DISH = "infant|weaning|chutney|pickle|sauce|preserve|jam|stock|dressing|syrup|powder|murabba|aspic|jelly|jellied";

// Verified Indian dishes with a known serving, for suggestions. Some INDB figures (mostly soups) are
// impossible, such as more energy in the protein than in the whole dish: they would rank first.
export async function dishesFor(userId) {
  const { rows } = await pool.query(
    `SELECT ${COLUMNS} FROM foods
     WHERE source = 'INDB' AND status = 'verified' AND owner_id IS NULL AND reported_at IS NULL AND ${notReportedBy("$3")}
       AND serving_kcal IS NOT NULL AND lower(serving_unit) <> ALL($1) AND name !~* $2
       AND abs(4 * protein_100g + 4 * carbs_100g + 9 * fat_100g - kcal_100g) <= 0.2 * kcal_100g`,
    [NOT_A_DISH_UNIT, `\\m(${NOT_A_DISH})`, userId]
  );
  const portions = await getPortions(userId);
  return rows.map((row) => withPortion(row, portions));
}
