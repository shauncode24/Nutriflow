import pool from "../config/db.js";

// Best matches first: hand-picked alias, exact name, name starting with the word, whole word, similarity.
export async function searchFoods(query, limit = 10) {
  const q = query.trim().toLowerCase().replace(/\s+/g, " ");
  if (q.length < 2) return [];
  const literal = q.replace(/[\\%_]/g, "\\$&");

  const { rows } = await pool.query(
    `SELECT id, code, name, source, serving_unit, serving_grams, serving_kcal, serving_protein,
            serving_carbs, serving_fat, kcal_100g, protein_100g, carbs_100g, fat_100g,
            is_estimated, estimate_note, default_to_serving
     FROM foods
     -- 0.4 is loose enough to forgive a typo such as "panner".
     WHERE search_text LIKE '%' || $2 || '%' OR word_similarity($1, search_text) >= 0.4
     ORDER BY
       ($1 = ANY(top_aliases)) DESC,
       ($1 = ANY(aliases)) DESC,
       EXISTS (SELECT 1 FROM unnest(aliases) a WHERE a LIKE $2 || ' %') DESC,
       (' ' || search_text || ' ' LIKE '% ' || $2 || ' %') DESC,
       word_similarity($1, search_text) DESC,
       length(name),
       name
     LIMIT $3`,
    [q, literal, limit]
  );
  return rows;
}
