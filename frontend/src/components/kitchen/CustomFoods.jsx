import { useState } from "react";
import LoadState from "../ui/LoadState";
import { useLoad } from "../../hooks/useLoad";
import { createCustomFood, deleteCustomFood, fetchCustomFoods, updateCustomFood } from "../../api/customFoodApi";
import { errorMessage } from "../../api/client";

const NUMBERS = [
  ["calories", "Calories (kcal)"],
  ["proteins", "Protein (g)"],
  ["carbs", "Carbs (g)"],
  ["fats", "Fat (g)"],
  ["fibre", "Fibre (g, optional)"],
  ["iron", "Iron (mg, optional)"],
];
const EMPTY = {
  name: "",
  basis: "serving",
  servingUnit: "",
  servingGrams: "",
  ...Object.fromEntries(NUMBERS.map(([key]) => [key, ""])),
};

const toForm = (food) => Object.fromEntries(Object.keys(EMPTY).map((key) => [key, String(food[key] ?? "")]));
const number = (value) => (value === "" ? null : Number(value));

export default function CustomFoods({ onChanged }) {
  const { data: foods, error, reload } = useLoad(fetchCustomFoods);
  const [form, setForm] = useState(EMPTY);
  // The ID of the food being edited.
  const [editing, setEditing] = useState(null);
  const [status, setStatus] = useState({
    saving: false,
    error: "",
    success: "",
  });

  const set = (key) => (e) => {
    setStatus({ saving: false, error: "", success: "" });
    setForm({ ...form, [key]: e.target.value });
  };

  const reset = () => {
    setForm(EMPTY);
    setEditing(null);
  };

  const run = async (action, success) => {
    setStatus({ saving: true, error: "", success: "" });
    try {
      await action();
      setStatus({ saving: false, error: "", success });
      await reload();
      onChanged();
    } catch (err) {
      setStatus({ saving: false, error: errorMessage(err), success: "" });
    }
  };

  const submit = (e) => {
    e.preventDefault();
    const food = {
      ...form,
      servingUnit: form.servingUnit.trim() || null,
      servingGrams: number(form.servingGrams),
      ...Object.fromEntries(NUMBERS.map(([key]) => [key, number(form[key])])),
    };
    run(async () => {
      if (editing) await updateCustomFood(editing, food);
      else await createCustomFood(food);
      reset();
    }, "Food saved.");
  };

  const remove = (food) => {
    if (!window.confirm(`Delete ${food.name}? It is also removed from your saved meals.`)) return;
    run(async () => {
      await deleteCustomFood(food.id);
      if (editing === food.id) reset();
    }, "Food deleted.");
  };

  return (
    <section className="panel" aria-labelledby="foods-title">
      <h2 id="foods-title">My foods</h2>
      <p className="info-text">Only you can see these. Search for them like any other food.</p>

      <form onSubmit={submit} aria-label="Food details" noValidate className="panel-form">
        <div className="fields">
          <label className="field">
            Food name
            <input value={form.name} onChange={set("name")} maxLength={100} />
          </label>
          <label className="field">
            Figures are per
            <select value={form.basis} onChange={set("basis")}>
              <option value="serving">serving</option>
              <option value="100g">100 g</option>
            </select>
          </label>
          <label className="field">
            Serving name{form.basis === "100g" && " (optional)"}
            <input value={form.servingUnit} onChange={set("servingUnit")} placeholder="bowl, piece…" maxLength={30} />
          </label>
          <label className="field">
            Serving weight in g{form.basis === "serving" && " (optional)"}
            <input type="number" min="1" step="any" value={form.servingGrams} onChange={set("servingGrams")} />
          </label>
          {NUMBERS.map(([key, label]) => (
            <label className="field" key={key}>
              {label}
              <input type="number" min="0" step="any" value={form[key]} onChange={set(key)} />
            </label>
          ))}
        </div>
        <div className="toolbar">
          <button type="submit" className="submit" disabled={status.saving}>
            {editing ? "Update food" : "Save food"}
          </button>
          {editing && (
            <button type="button" className="link-button" onClick={reset}>
              Cancel
            </button>
          )}
        </div>
      </form>
      {status.error && <div className="error-text">{status.error}</div>}
      {status.success && (
        <div className="success-text" role="status">
          {status.success}
        </div>
      )}

      <LoadState data={foods} error={error} onRetry={reload} />
      {foods?.length === 0 && <p className="info-text">No foods of your own yet.</p>}
      <ul className="rows">
        {foods?.map((food) => (
          <li key={food.id}>
            <span>
              <strong>{food.name}</strong> — {food.calories} kcal per{" "}
              {food.basis === "serving" ? food.servingUnit : "100 g"}
            </span>
            <span>
              <button
                type="button"
                className="link-button"
                aria-label={`Edit ${food.name}`}
                onClick={() => {
                  setForm(toForm(food));
                  setEditing(food.id);
                }}
              >
                Edit
              </button>
              <button
                type="button"
                className="link-button"
                aria-label={`Delete ${food.name}`}
                onClick={() => remove(food)}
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
