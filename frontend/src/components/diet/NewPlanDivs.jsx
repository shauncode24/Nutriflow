import { useState } from "react";
import FoodSearch from "./FoodSearch";
import { itemNutrients } from "../../hooks/usePlanEditor";
import { reportFood, resolveFood } from "../../api/foodApi";
import { errorMessage } from "../../api/client";

const EMPTY = { text: "", food: null, quantity: "1", unit: "g", editing: null };
const round = (value) => Math.round(value * 100) / 100;

// What to offer first for a food: one serving, or 100 g where no serving is known.
const defaultAmount = (food) =>
  food.servingUnit ? { quantity: "1", unit: food.servingUnit } : { quantity: "100", unit: "g" };

function NewPlanDivs({ title, mealType, image, items, onAdd, onReplace, onRemove }) {
  const [form, setForm] = useState(EMPTY);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");
  const [reported, setReported] = useState([]);

  const { food, editing } = form;
  // An older saved item has no food to search again; its quantity can still change.
  const unlinked = editing && !editing.foodId && form.text === editing.name;
  const units = food ? ["g", ...(food.servingUnit ? [food.servingUnit] : [])] : [form.unit];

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

  const submit = async (e) => {
    e.preventDefault();
    const text = form.text.trim();
    if (!text || searching) return;

    if (!food && !unlinked) {
      setSearching(true);
      setError("");
      try {
        const found = await resolveFood(text);
        // Shown for confirmation; the next Add puts it in the plan.
        setForm((current) =>
          current.text.trim() === text ? { ...current, food: found, text: found.name, ...defaultAmount(found) } : current
        );
      } catch (err) {
        setError(errorMessage(err, "We couldn't find that food. Check the spelling or try another name."));
      } finally {
        setSearching(false);
      }
      return;
    }

    const quantity = round(Number(form.quantity));
    if (!(quantity > 0) || quantity > 10000) return setError("Enter a quantity between 0.01 and 10000.");

    const item = {
      mealType,
      quantity,
      unit: form.unit,
      food,
      foodId: food?.id ?? null,
      name: food?.name ?? editing.name,
    };
    if (editing) onReplace(editing.key, item);
    else onAdd(item);
    setForm(EMPTY);
  };

  const edit = (item) =>
    update({ text: item.name, food: item.food, quantity: String(item.quantity), unit: item.unit, editing: item });

  const report = async (foodId) => {
    try {
      await reportFood(foodId);
      setReported((list) => [...list, foodId]);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <div className="plan-default plan-divisions">
      <div className="plan-default plan-upper">
        <div className="plan-default plan-divisions-image">
          <img src={image} height="100%" width="100%" alt="" />
        </div>
        <div className="plan-default plan-divisions-title">{title}</div>
      </div>

      <form className="food-form" onSubmit={submit} aria-label={title} noValidate>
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
        <button type="submit" className="submit" disabled={searching}>
          {editing ? "Update" : "Add"}
        </button>
        {editing && (
          <button type="button" className="link-button" onClick={() => update(EMPTY)}>
            Cancel
          </button>
        )}
      </form>
      {searching && <div className="info-text">Searching…</div>}
      {error && <div className="error-text">{error}</div>}
      {food?.isEstimated && !searching && <div className="info-text">The figures for this food are estimates.</div>}

      <div className="plan-default plan-divisions-display-div">
        <ul className="plan-default food-list">
          {items.map((item) => {
            const nutrients = itemNutrients(item);
            return (
              <li className="plan-default food-item" key={item.key}>
                <div className="plan-default food-li">
                  <span style={{ textTransform: "capitalize" }}>
                    {item.name}
                    {item.food?.isEstimated && <span className="estimated-tag">Estimated</span>}
                  </span>
                  <div className="plan-default food-name">
                    <div className="food-user-qty">
                      ({item.quantity} {item.unit})
                    </div>
                    <button type="button" className="plan-default edit-btn" onClick={() => edit(item)} title="Edit">
                      ✏️
                    </button>
                    <button
                      type="button"
                      className="plan-default edit-btn"
                      onClick={() => {
                        onRemove(item.key);
                        if (editing?.key === item.key) update(EMPTY);
                      }}
                      title="Delete"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
                <div className="plan-default food-qtys">
                  Calories: {nutrients.calories.toFixed(1)} &nbsp;|&nbsp; Proteins: {nutrients.proteins.toFixed(1)}g
                  &nbsp;|&nbsp; Fats: {nutrients.fats.toFixed(1)}g &nbsp;|&nbsp; Carbs: {nutrients.carbs.toFixed(1)}g
                  {item.food?.isEstimated &&
                    (reported.includes(item.foodId) ? (
                      <span> &nbsp;Reported, thank you.</span>
                    ) : (
                      <button type="button" className="link-button" onClick={() => report(item.foodId)}>
                        Looks wrong
                      </button>
                    ))}
                </div>
              </li>
            );
          })}
        </ul>
        {items.length === 0 && <div className="inner-text">No foods added yet. Search and add above.</div>}
      </div>
    </div>
  );
}

export default NewPlanDivs;
