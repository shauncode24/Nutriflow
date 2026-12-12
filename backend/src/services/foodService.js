import pool from "../config/db.js";

export const normalise = (value) => value.trim().toLowerCase().replace(/\s+/g, " ");

const COLUMNS = `id, name, serving_unit, serving_grams, serving_kcal, serving_protein, serving_carbs, serving_fat,
  kcal_100g, protein_100g, carbs_100g, fat_100g, is_estimated`;
// The importer's names, plus wording people have used since.
const ALL_NAMES = "(search_text || ' | ' || array_to_string(user_aliases, ' | '))";

// What the browser sees. Where a food came from stays on the server.
export const toPublicFood = (row) => {
  const hasServing = Boolean(row.serving_unit) && row.serving_kcal !== null;
  return {
    id: row.id,
    name: row.name,
    isEstimated: row.is_estimated,
    servingUnit: hasServing ? row.serving_unit : null,
    servingGrams: row.serving_grams,
    serving: hasServing
      ? {
          calories: row.serving_kcal,
          proteins: row.serving_protein,
          carbs: row.serving_carbs,
          fats: row.serving_fat,
        }
      : null,
    per100g: { calories: row.kcal_100g, proteins: row.protein_100g, carbs: row.carbs_100g, fats: row.fat_100g },
  };
};

// Best matches first: hand-picked alias, exact name, verified, name starting with the word, whole word, similarity.
export async function searchFoods(query, limit = 10) {
  const q = normalise(query);
  if (q.length < 2) return [];
  const literal = q.replace(/[\\%_]/g, "\\$&");

  const { rows } = await pool.query(
    `SELECT ${COLUMNS}
     FROM foods
     -- 0.4 is loose enough to forgive a typo such as "panner".
     WHERE reported_at IS NULL AND (${ALL_NAMES} LIKE '%' || $2 || '%' OR word_similarity($1, ${ALL_NAMES}) >= 0.4)
     ORDER BY
       ($1 = ANY(top_aliases)) DESC,
       ($1 = ANY(aliases || user_aliases) OR $1 = lower(name)) DESC,
       (status = 'verified') DESC,
       EXISTS (SELECT 1 FROM unnest(aliases) a WHERE a LIKE $2 || ' %') DESC,
       (' ' || search_text || ' ' LIKE '% ' || $2 || ' %') DESC,
       word_similarity($1, ${ALL_NAMES}) DESC,
       length(name),
       name
     LIMIT $3`,
    [q, literal, limit]
  );
  return rows;
}

// An exact name or alias, or a food whose names hold every word typed. Fuzzy matches do not count.
export async function findConfidentMatch(query) {
  const q = normalise(query);
  const words = q.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  if (words.length === 0) return null;

  const { rows } = await pool.query(
    `SELECT ${COLUMNS}
     FROM foods
     WHERE reported_at IS NULL AND (
       lower(name) = $1 OR $1 = ANY(aliases || top_aliases || user_aliases)
       OR (SELECT bool_and(' ' || regexp_replace(lower(${ALL_NAMES}), '[^[:alnum:]]+', ' ', 'g') || ' ' LIKE '% ' || w || ' %')
           FROM unnest($2::text[]) w)
     )
     ORDER BY
       ($1 = ANY(top_aliases)) DESC,
       ($1 = ANY(aliases || user_aliases) OR $1 = lower(name)) DESC,
       (status = 'verified') DESC,
       length(name),
       name
     LIMIT 1`,
    [q, words]
  );
  return rows[0] ?? null;
}

// A food already known by one of these names, hidden or not. The first name given wins.
export async function findByNames(names) {
  const { rows } = await pool.query(
    `SELECT ${COLUMNS}, reported_at
     FROM foods, unnest($1::text[]) WITH ORDINALITY AS wanted(value, position)
     WHERE lower(name) = value OR value = ANY(aliases || top_aliases || user_aliases)
     ORDER BY position, (status = 'verified') DESC, length(name)
     LIMIT 1`,
    [names]
  );
  return rows[0] ?? null;
}

export async function addUserAlias(foodId, alias) {
  await pool.query(
    `UPDATE foods SET user_aliases = user_aliases || $2::text
     WHERE id = $1 AND lower(name) <> $2 AND NOT ($2 = ANY(aliases || top_aliases || user_aliases))`,
    [foodId, alias]
  );
}
