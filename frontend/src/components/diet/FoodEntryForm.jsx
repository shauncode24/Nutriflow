import { useRef, useState } from "react";
import FoodSearch from "./FoodSearch";
import Button from "../ui/Button";
import { FieldError, FormAlert } from "../ui/errors";
import { LongWait } from "../ui/loading";
import { resolveFood } from "../../api/foodApi";
import { invalid, toAppError } from "../../utils/errors";

const EMPTY = { text: "", food: null, quantity: "1", unit: "g" };
const round = (value) => Math.round(value * 100) / 100;

const unitsOf = (food) => [food.per100g && "g", food.servingUnit].filter(Boolean);

// What to offer first for a food: one serving, or 100 g where no serving is known.
const defaultAmount = (food) =>
  food.servingUnit ? { quantity: "1", unit: food.servingUnit } : { quantity: "100", unit: "g" };

const fromItem = (item) => {
  if (!item) return EMPTY;
  const form = { text: item.name, food: item.food, quantity: String(item.quantity), unit: item.unit };
  // The food's serving may have been renamed since.
  return item.food && !unitsOf(item.food).includes(item.unit) ? { ...form, ...defaultAmount(item.food) } : form;
};

// Quantity, food and unit. `editing` is the item being changed, if any; give the form a key per item.
// `onSubmit` may be async: if it throws, what was typed stays.
export default function FoodEntryForm({ label, editing, onSubmit, onCancel }) {
  const [form, setForm] = useState(() => fromItem(editing));
  const [busy, setBusy] = useState("");
  const [error, setError] = useState(null);
  // A lookup that was cancelled, or overtaken, is ignored when it answers.
  const lookup = useRef(0);

  const { food } = form;
  // An older saved item has no food to search again; its quantity can still change.
  const unlinked = editing && !editing.foodId && form.text === editing.name;
  const units = food ? unitsOf(food) : [form.unit];
  const quantityError = error?.field === "quantity" ? error.message : "";

  const update = (changes) => {
    setError(null);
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
    const request = ++lookup.current;
    setBusy("search");
    setError(null);
    try {
      const found = await resolveFood(text);
      if (request !== lookup.current) return;
      // Shown for confirmation; the next Add uses it.
      setForm((current) =>
        current.text.trim() === text ? { ...current, food: found, text: found.name, ...defaultAmount(found) } : current
      );
    } catch (err) {
      if (request === lookup.current) setError(toAppError(err, "Couldn't find that food"));
    }
    if (request === lookup.current) setBusy("");
  };

  const cancelSearch = () => {
    lookup.current += 1;
    setBusy("");
  };

  const submit = async (e) => {
    e.preventDefault();
    const text = form.text.trim();
    if (!text || busy) return;
    if (!food && !unlinked) return search(text);

    const quantity = round(Number(form.quantity));
    if (!(quantity > 0) || quantity > 10000) {
      return setError(invalid("Enter a quantity between 0.01 and 10000.", "quantity"));
    }

    setBusy("save");
    try {
      await onSubmit({ quantity, unit: form.unit, food, foodId: food?.id ?? null, name: food?.name ?? editing.name });
      setForm(EMPTY);
    } catch (err) {
      setError(toAppError(err, "Couldn't save that food"));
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
          aria-invalid={quantityError ? true : undefined}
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
        <Button
          type="submit"
          className="submit"
          pending={Boolean(busy)}
          pendingLabel={busy === "search" ? "Searching" : editing ? "Saving" : "Adding"}
        >
          {editing ? "Update" : "Add"}
        </Button>
        {onCancel && (
          <button type="button" className="link-button" onClick={onCancel}>
            Cancel
          </button>
        )}
      </form>
      {busy === "search" && (
        <LongWait message="Looking that food up. This can take up to a minute." onCancel={cancelSearch} />
      )}
      <FieldError>{quantityError}</FieldError>
      {!quantityError && <FormAlert error={error} />}
      {food?.isEstimated && !busy && <div className="info-text">The figures for this food are estimates.</div>}
    </>
  );
}
