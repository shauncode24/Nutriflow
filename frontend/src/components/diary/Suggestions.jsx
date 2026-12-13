import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Button from "../ui/Button";
import Card from "../ui/Card";
import Field from "../ui/Field";
import { FormAlert } from "../ui/errors";
import { Loader, SkeletonRow } from "../ui/loading";
import { useAction } from "../../hooks/useAction";
import { useLoad } from "../../hooks/useLoad";
import { fetchSuggestions } from "../../api/suggestionApi";

const NUTRIENTS = {
  proteins: ["protein", "g"],
  fibre: ["fibre", "g"],
  iron: ["iron", "mg"],
};

export default function Suggestions({ date, day, meal, onAdd }) {
  const [nutrient, setNutrient] = useState("");
  const adding = useAction();

  const load = useCallback(() => fetchSuggestions(date, nutrient), [date, nutrient]);
  const suggestions = useLoad(load, "Couldn't load suggestions");
  const { reload } = suggestions;

  // The diary has changed. The list stays on screen while the new one loads.
  useEffect(() => {
    reload();
  }, [day, reload]);

  const add = (food) =>
    adding.run(() => onAdd({ foodId: food.id, quantity: 1, unit: food.servingUnit }), {
      key: food.id,
      context: `Couldn't add ${food.name}`,
    });

  return (
    <Card title="Complete my plate">
      <Field label="Fill up on">
        <select value={nutrient} onChange={(e) => setNutrient(e.target.value)}>
          <option value="">Whatever I need most</option>
          <option value="proteins">Protein</option>
          <option value="fibre">Fibre</option>
          <option value="iron">Iron</option>
        </select>
      </Field>
      <Loader state={suggestions} skeleton={<SkeletonRow />} label="Loading suggestions">
        {(data) => {
          if (data.needsProfile) {
            return (
              <p className="info-text">
                <Link to="/profile" className="link-button">
                  Fill in your profile
                </Link>{" "}
                to get suggestions.
              </p>
            );
          }
          const [word, unit] = NUTRIENTS[data.nutrient] ?? [];
          const left = data.remaining[data.nutrient];
          return (
            <>
              <p>
                {left > 0
                  ? `${left} ${unit} of ${word} left for this day.`
                  : `You have reached your ${word} target for this day.`}
              </p>
              {left > 0 && data.foods.length === 0 && <p className="info-text">No suitable dish found.</p>}
              <ul className="rows" aria-label="Suggested dishes">
                {data.foods.map((food) => (
                  <li key={food.id}>
                    <span>
                      <strong>{food.name}</strong>
                      {food.isEstimated && <span className="estimated-tag">Estimated</span>}
                      <br />1 {food.servingUnit}: {Math.round(food.serving[data.nutrient] * 10) / 10} {unit} {word},{" "}
                      {Math.round(food.serving.calories)} kcal
                    </span>
                    <Button
                      aria-label={`Add ${food.name} to ${meal}`}
                      pending={adding.pending === food.id}
                      pendingLabel="Adding"
                      onClick={() => add(food)}
                    >
                      Add
                    </Button>
                  </li>
                ))}
              </ul>
            </>
          );
        }}
      </Loader>
      <FormAlert error={adding.error} />
    </Card>
  );
}
