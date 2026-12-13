import pool from "../config/db.js";
import { searchFoods, toPublicFood } from "../services/foodService.js";
import { resolveFood } from "../services/foodLookupService.js";

export const search = async (req, res) => {
  const rows = await searchFoods(req.userId, req.valid.query.q);
  res.json(rows.map(toPublicFood));
};

export const resolve = async (req, res) => {
  res.json(await resolveFood(req.userId, req.valid.body.text));
};

// Only estimates can be reported. A reported food leaves search until it has been reviewed.
export const report = async (req, res) => {
  const updated = await pool.query(
    `UPDATE foods SET reported_at = COALESCE(reported_at, now()), reported_by = COALESCE(reported_by, $2)
     WHERE id = $1 AND is_estimated AND owner_id IS NULL`,
    [req.valid.params.foodId, req.userId]
  );
  if (updated.rowCount === 0) return res.status(404).json({ error: "Food not found" });
  res.json({ message: "Thanks. We'll check this food." });
};
