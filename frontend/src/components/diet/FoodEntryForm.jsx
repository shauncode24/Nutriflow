import { useState } from "react";
import FoodSearch from "./FoodSearch";
import { resolveFood } from "../../api/foodApi";
import { errorMessage } from "../../api/client";

const EMPTY = { text: "", food: null, quantity: "1", unit: "g" };
const round = (value) => Math.round(value * 100) / 100;

const unitsOf = (food) => [food.per100g && "g", food.servingUnit].filter(Boolean);

// What to offer first for a food: one serving, or 100 g where no serving is known.
const defaultAmount = (food) =>
  food.servingUnit ? { quantity: "1", unit: food.servingUnit } : { quantity: "100", unit: "g" };

const fromItem = (item) => {
  if (!item) return EMPTY;
  const form = {
    text: item.name,
    food: item.food,
    quantity: String(item.quantity),
    unit: item.unit,
  };
  // The food's serving may have been renamed since.
  return item.food && !unitsOf(item.food).includes(item.unit) ? { ...form, ...defaultAmount(item.food) } : form;
};

// Quantity, food and unit. `editing` is the item being changed, if any; give the form a key per item.
// `onSubmit` may be async: if it throws, what was typed stays.
export default function FoodEntryForm({ label, editing, onSubmit, onCancel }) {
  const [form, setForm] = useState(() => fromItem(editing));
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const { food } = form;
  // An older saved item has no food to search again; its quantity can still change.
  const unlinked = editing && !editing.foodId && form.text === editing.name;
  const units = food ? unitsOf(food) : [form.unit];

  const update = (changes) => {
    setError("");
    setForm((current) => ({ ...current, ...changes }));
  };

  const pick = (chosen) => update({ food: chosen, text: chosen.name, ...defaultAmount(chosen) });

  const changeUnit = (unit) => {
    const quantity = Number(form.quantity);
    const grams = food?.servingGrams;
    let next = form.quantity;
    if (grams && quantity > 0 && unit !== form.unit) {
      next = String(unit === "g" ? Math.round(quantity * grams) : round(quantity / grams));
    }
    update({ unit, quantity: next });
  };

  const search = async (text) => {
    setBusy("Searching…");
    setError("");
    try {
      const found = await resolveFood(text);
      // Shown for confirmation; the next Add uses it.
      setForm((current) =>
        current.text.trim() === text
          ? {
              ...current,
              food: found,
              text: found.name,
              ...defaultAmount(found),
            }
          : current,
      );
    } catch (err) {
      setError(errorMessage(err, "We couldn't find that food. Check the spelling or try another name."));
    } finally {
      setBusy("");
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    const text = form.text.trim();
    if (!text || busy) return;
    if (!food && !unlinked) return search(text);

    const quantity = round(Number(form.quantity));
    if (!(quantity > 0) || quantity > 10000) return setError("Enter a quantity between 0.01 and 10000.");

    setBusy("Saving…");
    try {
      await onSubmit({
        quantity,
        unit: form.unit,
        food,
        foodId: food?.id ?? null,
        name: food?.name ?? editing.name,
      });
      setForm(EMPTY);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy("");
    }
  };

  return (
    <>
      <form className="food-form" onSubmit={submit} aria-label={label} noValidate>
        <input
          type="number"
          className="plan-default quantity-input"
          value={form.quantity}
          onChange={(e) => update({ quantity: e.target.value })}
          placeholder="Qty"
          aria-label="Quantity"
          min="0"
          step="any"
        />
        <FoodSearch
          value={form.text}
          picked={Boolean(food)}
          onType={(text) => update({ text, food: null, ...(food ? { unit: "g" } : {}) })}
          onPick={pick}
        />
        <select
          value={form.unit}
          onChange={(e) => changeUnit(e.target.value)}
          className="plan-default unit-select"
          aria-label="Unit"
        >
          {units.map((u) => (
            <option key={u} value={u}>
              {u}
            </option>
          ))}
        </select>
        <button type="submit" className="submit" disabled={Boolean(busy)}>
          {editing ? "Update" : "Add"}
        </button>
        {onCancel && (
          <button type="button" className="link-button" onClick={onCancel}>
            Cancel
          </button>
        )}
      </form>
      {busy === "Searching…" && <div className="info-text">{busy}</div>}
      {error && <div className="error-text">{error}</div>}
      {food?.isEstimated && !busy && <div className="info-text">The figures for this food are estimates.</div>}
    </>
  );
}
