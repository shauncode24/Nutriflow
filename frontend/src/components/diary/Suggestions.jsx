import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import LoadState from "../ui/LoadState";
import { useLoad } from "../../hooks/useLoad";
import { fetchSuggestions } from "../../api/suggestionApi";
import { errorMessage } from "../../api/client";

const NUTRIENTS = {
  proteins: ["protein", "g"],
  fibre: ["fibre", "g"],
  iron: ["iron", "mg"],
};

export default function Suggestions({ date, day, meal, onAdd }) {
  const [nutrient, setNutrient] = useState("");
  const [adding, setAdding] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(() => fetchSuggestions(date, nutrient), [date, nutrient]);
  const { data, error: loadError, reload } = useLoad(load, "Could not load suggestions.");

  // The diary has changed. The list stays on screen while the new one loads.
  useEffect(() => {
    reload();
  }, [day, reload]);

  const add = async (food) => {
    setAdding(food.id);
    setError("");
    try {
      await onAdd({ foodId: food.id, quantity: 1, unit: food.servingUnit });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setAdding(null);
    }
  };

  const [word, unit] = NUTRIENTS[data?.nutrient] ?? [];

  return (
    <section className="panel" aria-labelledby="plate-title">
      <h2 id="plate-title">Complete my plate</h2>
      <label className="field">
        Fill up on
        <select value={nutrient} onChange={(e) => setNutrient(e.target.value)}>
          <option value="">Whatever I need most</option>
          <option value="proteins">Protein</option>
          <option value="fibre">Fibre</option>
          <option value="iron">Iron</option>
        </select>
      </label>
      <LoadState data={data} error={loadError} onRetry={reload} />
      {data?.needsProfile && (
        <p className="info-text">
          <Link to="/profile" className="link-button">
            Fill in your profile
          </Link>{" "}
          to get suggestions.
        </p>
      )}
      {data?.foods && (
        <>
          <p>
            {data.remaining[data.nutrient] > 0
              ? `${data.remaining[data.nutrient]} ${unit} of ${word} left for this day.`
              : `You have reached your ${word} target for this day.`}
          </p>
          {data.remaining[data.nutrient] > 0 && data.foods.length === 0 && (
            <p className="info-text">No suitable dish found.</p>
          )}
          <ul className="rows" aria-label="Suggested dishes">
            {data.foods.map((food) => (
              <li key={food.id}>
                <span>
                  <strong>{food.name}</strong>
                  {food.isEstimated && <span className="estimated-tag">Estimated</span>}
                  <br />1 {food.servingUnit}: {Math.round(food.serving[data.nutrient] * 10) / 10} {unit} {word},{" "}
                  {Math.round(food.serving.calories)} kcal
                </span>
                <button
                  type="button"
                  className="submit"
                  aria-label={`Add ${food.name} to ${meal}`}
                  disabled={adding !== null}
                  onClick={() => add(food)}
                >
                  Add
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {error && <div className="error-text">{error}</div>}
    </section>
  );
}
