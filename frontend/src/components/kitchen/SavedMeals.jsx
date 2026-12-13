import { useEffect, useState } from "react";
import FoodEntryForm from "../diet/FoodEntryForm";
import LoadState from "../ui/LoadState";
import { useLoad } from "../../hooks/useLoad";
import { createSavedMeal, deleteSavedMeal, fetchSavedMeals, updateSavedMeal } from "../../api/savedMealApi";
import { errorMessage } from "../../api/client";

const EMPTY = { id: null, name: "", items: [] };

let nextKey = 0;
const withKey = (item) => ({ ...item, key: ++nextKey });

export default function SavedMeals({ version }) {
  const { data: meals, error, reload } = useLoad(fetchSavedMeals);
  const [draft, setDraft] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [status, setStatus] = useState({
    saving: false,
    error: "",
    success: "",
  });

  // The foods above have changed.
  useEffect(() => {
    if (version) reload();
  }, [version, reload]);

  const change = (update) => {
    setStatus({ saving: false, error: "", success: "" });
    setDraft(update);
  };

  const reset = () => {
    setDraft(EMPTY);
    setEditing(null);
  };

  const submitItem = (entry) => {
    change((d) => ({
      ...d,
      items: editing
        ? d.items.map((i) => (i.key === editing.key ? { ...i, ...entry } : i))
        : [...d.items, withKey(entry)],
    }));
    setEditing(null);
  };

  const run = async (action, success) => {
    setStatus({ saving: true, error: "", success: "" });
    try {
      await action();
      setStatus({ saving: false, error: "", success });
      await reload();
    } catch (err) {
      setStatus({ saving: false, error: errorMessage(err), success: "" });
    }
  };

  const save = () => {
    if (!draft.name.trim()) return setStatus({ saving: false, error: "Enter a name.", success: "" });
    if (draft.items.length === 0)
      return setStatus({
        saving: false,
        error: "Add at least one food.",
        success: "",
      });
    const body = {
      name: draft.name,
      items: draft.items.map(({ foodId, quantity, unit }) => ({
        foodId,
        quantity,
        unit,
      })),
    };
    return run(async () => {
      if (draft.id) await updateSavedMeal(draft.id, body);
      else await createSavedMeal(body);
      reset();
    }, "Meal saved.");
  };

  const open = (meal) => {
    change({ id: meal.id, name: meal.name, items: meal.items.map(withKey) });
    setEditing(null);
  };

  const remove = (meal) => {
    if (!window.confirm(`Delete the saved meal ${meal.name}?`)) return;
    run(async () => {
      await deleteSavedMeal(meal.id);
      if (draft.id === meal.id) reset();
    }, "Meal deleted.");
  };

  return (
    <section className="panel" aria-labelledby="meals-title">
      <h2 id="meals-title">Saved meals</h2>
      <p className="info-text">Name a set of foods, then add them all at once to a plan or your diary.</p>

      <label className="field">
        Meal name
        <input value={draft.name} onChange={(e) => change({ ...draft, name: e.target.value })} maxLength={100} />
      </label>
      <ul className="rows" aria-label="Foods in this meal">
        {draft.items.map((item) => (
          <li key={item.key}>
            <span>
              {item.name} ({item.quantity} {item.unit})
            </span>
            <span>
              <button
                type="button"
                className="link-button"
                aria-label={`Change ${item.name}`}
                onClick={() => setEditing(item)}
              >
                Change
              </button>
              <button
                type="button"
                className="link-button"
                aria-label={`Remove ${item.name}`}
                onClick={() => {
                  change((d) => ({
                    ...d,
                    items: d.items.filter((i) => i.key !== item.key),
                  }));
                  if (editing?.key === item.key) setEditing(null);
                }}
              >
                Remove
              </button>
            </span>
          </li>
        ))}
      </ul>
      <FoodEntryForm
        key={editing?.key ?? "new"}
        label="Food for the saved meal"
        editing={editing}
        onSubmit={submitItem}
        onCancel={editing && (() => setEditing(null))}
      />
      <div className="toolbar">
        <button type="button" className="submit" onClick={save} disabled={status.saving}>
          {draft.id ? "Update meal" : "Save meal"}
        </button>
        {(draft.id || draft.name || draft.items.length > 0) && (
          <button type="button" className="link-button" onClick={reset}>
            Clear
          </button>
        )}
      </div>
      {status.error && <div className="error-text">{status.error}</div>}
      {status.success && (
        <div className="success-text" role="status">
          {status.success}
        </div>
      )}

      <LoadState data={meals} error={error} onRetry={reload} />
      {meals?.length === 0 && <p className="info-text">No saved meals yet.</p>}
      <ul className="rows">
        {meals?.map((meal) => (
          <li key={meal.id}>
            <span>
              <strong>{meal.name}</strong> — {Math.round(meal.calories)} kcal:{" "}
              {meal.items.map((i) => i.name).join(", ")}
            </span>
            <span>
              <button type="button" className="link-button" aria-label={`Edit ${meal.name}`} onClick={() => open(meal)}>
                Edit
              </button>
              <button
                type="button"
                className="link-button"
                aria-label={`Delete ${meal.name}`}
                onClick={() => remove(meal)}
              >
                Delete
              </button>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
