import { useState } from "react";

// Chooses one of the saved meals and adds all of it. Shows nothing until there is one.
export default function SavedMealPicker({ label, meals, onAdd }) {
  const [chosen, setChosen] = useState("");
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
      <button
        type="button"
        className="submit"
        disabled={!meal}
        onClick={() => {
          onAdd(meal);
          setChosen("");
        }}
      >
        Add meal
      </button>
    </div>
  );
}
