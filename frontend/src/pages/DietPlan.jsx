import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import NewPlanDivs from "../components/diet/NewPlanDivs";
import Plans from "../components/diet/Plans";
import DailySummary from "../components/diet/DailySummary";
import Sidebar from "../components/ui/Sidebar";
import { MEALS, itemNutrients, usePlanEditor } from "../hooks/usePlanEditor";
import { deletePlan, fetchPlans } from "../api/mealApi";
import { fetchSavedMeals } from "../api/savedMealApi";
import { errorMessage } from "../api/client";
import { useLoad } from "../hooks/useLoad";
import "../styles/DietPlan.css";

const SECTIONS = {
  Breakfast: ["Breakfast", "https://www.svgrepo.com/show/1877/fried-egg.svg"],
  Lunch: ["Lunch", "https://www.svgrepo.com/show/503649/lunch.svg"],
  Dinner: [
    "Dinner",
    "https://cdn.iconscout.com/icon/free/png-256/free-dinner-icon-download-in-svg-png-gif-file-formats--delicious-logo-food-restaurant-barbeque-pack-drink-icons-6131407.png?f=webp&w=256",
  ],
  Snack: [
    "Snacks",
    "https://cdn.iconscout.com/icon/free/png-256/free-snacks-icon-download-in-svg-png-gif-file-formats--burger-coldrink-fast-food-cinema-pack-entertainment-icons-1489357.png?f=webp&w=256",
  ],
};

function DietPlan() {
  const navigate = useNavigate();
  const [plans, setPlans] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setPlans(await fetchPlans());
      setError("");
    } catch (err) {
      setError(errorMessage(err, "Could not load your plans."));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const editor = usePlanEditor({ onSaved: load });
  const { draft, status } = editor;
  // Without them the editor still works, so a failure is not shown.
  const { data: savedMeals } = useLoad(fetchSavedMeals);

  const run = async (action) => {
    setError("");
    try {
      await action();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const totals = { calories: 0, proteins: 0, carbs: 0, fats: 0 };
  for (const item of draft?.items ?? []) {
    const nutrients = itemNutrients(item);
    for (const key of Object.keys(totals)) totals[key] += nutrients[key];
  }

  return (
    <div className="plan-default plan-body">
      <Sidebar />

      <div className="plan-default plan-header">
        <div className="plan-default plan-header-title">Create Your Personal Diet Plan</div>
        <div className="plan-default plan-header-subtitle">
          Design a customized meal plan that fits your lifestyle and goals
        </div>
      </div>

      {error && <div className="error-text">{error}</div>}

      {!draft && (
        <div className="plan-default plan-main-section">
          <div className="plan-default plan-main-section-header">
            <div className="plan-default plan-main-section-title">Your Meal Plans</div>
            <div className="plan-default plan-main-section-button-div">
              <button className="plan-default plan-main-section-button" onClick={editor.start}>
                + Add a New Plan
              </button>
            </div>
          </div>

          <div className="plan-default plan-main-section-body">
            {!plans && !error && <div className="page-message">Loading your plans…</div>}
            {plans?.map((plan) => (
              <Plans
                key={plan.id}
                calories={plan.calories}
                proteins={plan.proteins}
                carbs={plan.carbs}
                created={plan.createdAt}
                planId={plan.id}
                planName={plan.name}
                deletePlan={() =>
                  run(async () => {
                    await deletePlan(plan.id);
                    await load();
                  })
                }
                onClick={() => run(() => editor.open(plan.id))}
                onView={() => navigate(`/insights/${plan.id}`)}
              />
            ))}
            {plans?.length === 0 && (
              <div style={{ padding: 20, width: "100%", fontFamily: "Outfit", color: "var(--color-text-on-brand)" }}>
                No meal plans found. Click "Add a New Plan" to get started!
              </div>
            )}
          </div>
        </div>
      )}

      {draft && (
        <>
          <div className="plan-default new-plan-div">
            <div className="plan-default new-plan-title">
              <input
                type="text"
                value={draft.name}
                onChange={(e) => editor.setName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && editor.save()}
                placeholder="Enter plan name"
                aria-label="Plan name"
                maxLength={200}
                className="plan-default plan-name"
              />
            </div>
            <div className="plan-default new-plan-divisions">
              {MEALS.map((meal) => (
                <NewPlanDivs
                  // A different plan starts with empty forms.
                  key={`${draft.planId}-${meal}`}
                  title={SECTIONS[meal][0]}
                  image={SECTIONS[meal][1]}
                  mealType={meal}
                  items={draft.items.filter((item) => item.mealType === meal)}
                  savedMeals={savedMeals}
                  onAdd={editor.addItem}
                  onReplace={editor.replaceItem}
                  onRemove={editor.removeItem}
                />
              ))}
            </div>
          </div>

          <DailySummary
            cals={Math.round(totals.calories)}
            proteins={Math.round(totals.proteins)}
            carbs={Math.round(totals.carbs)}
            fats={Math.round(totals.fats)}
            saving={status.saving}
            error={status.error}
            onSave={editor.save}
            onCancel={editor.close}
          />
        </>
      )}
    </div>
  );
}

export default DietPlan;
