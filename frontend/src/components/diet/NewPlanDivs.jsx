import { useState } from "react";
import FoodEntryForm from "./FoodEntryForm";
import SavedMealPicker from "./SavedMealPicker";
import { itemNutrients } from "../../hooks/usePlanEditor";
import { reportFood } from "../../api/foodApi";
import { toAppError } from "../../utils/errors";
import { FormAlert } from "../ui/errors";

function NewPlanDivs({ title, mealType, image, items, savedMeals, onAdd, onReplace, onRemove }) {
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState(null);
  const [reported, setReported] = useState([]);

  const submit = (entry) => {
    const item = { mealType, ...entry };
    if (editing) onReplace(editing.key, item);
    else onAdd(item);
    setEditing(null);
  };

  // Each food arrives as an ordinary item, so it can still be changed.
  const addMeal = (meal) => {
    for (const { foodId, name, quantity, unit, food, calories } of meal.items) {
      if (calories !== null) onAdd({ mealType, foodId, name, quantity, unit, food });
    }
  };

  const report = async (foodId) => {
    try {
      setError(null);
      await reportFood(foodId);
      setReported((list) => [...list, foodId]);
    } catch (err) {
      setError(toAppError(err, "Couldn't send that report"));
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

      <FoodEntryForm
        key={editing?.key ?? "new"}
        label={title}
        editing={editing}
        onSubmit={submit}
        onCancel={editing && (() => setEditing(null))}
      />
      <SavedMealPicker label={`Saved meal for ${title}`} state={savedMeals} onAdd={addMeal} />
      <FormAlert error={error} />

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
                    <button type="button" className="plan-default edit-btn" onClick={() => setEditing(item)} title="Edit">
                      ✏️
                    </button>
                    <button
                      type="button"
                      className="plan-default edit-btn"
                      onClick={() => {
                        onRemove(item.key);
                        if (editing?.key === item.key) setEditing(null);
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
