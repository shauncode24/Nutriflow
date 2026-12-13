import { useState } from "react";
import Button from "../ui/Button";
import { SectionError } from "../ui/errors";

// Chooses one of the saved meals and adds all of it. Shows nothing until there is one.
// `state` is what useLoad(fetchSavedMeals) returns.
export default function SavedMealPicker({ label, state, pending, onAdd }) {
  const [chosen, setChosen] = useState("");
  if (state.error) return <SectionError error={state.error} onRetry={state.reload} />;
  const meals = state.data;
  if (!meals?.length) return null;
  const meal = meals.find((m) => String(m.id) === chosen);

  return (
    <div className="meal-picker">
      <select value={chosen} onChange={(e) => setChosen(e.target.value)} aria-label={label}>
        <option value="">Saved meals…</option>
        {meals.map((m) => (
          <option key={m.id} value={m.id}>
            {m.name}
          </option>
        ))}
      </select>
      <Button
        disabled={!meal}
        pending={pending}
        pendingLabel="Adding"
        onClick={() => {
          onAdd(meal);
          setChosen("");
        }}
      >
        Add meal
      </Button>
    </div>
  );
}
