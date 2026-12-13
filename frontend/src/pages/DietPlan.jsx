import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, UtensilsCrossed } from "lucide-react";
import NewPlanDivs from "../components/diet/NewPlanDivs";
import Plans from "../components/diet/Plans";
import DailySummary from "../components/diet/DailySummary";
import Button from "../components/ui/Button";
import EmptyState from "../components/ui/EmptyState";
import PageHeader from "../components/ui/PageHeader";
import { ConfirmDialog } from "../components/ui/Dialog";
import { FieldError } from "../components/ui/errors";
import { Loader, SkeletonCard } from "../components/ui/loading";
import { toast } from "../components/ui/toast";
import { MEALS, itemNutrients, usePlanEditor } from "../hooks/usePlanEditor";
import { useAction } from "../hooks/useAction";
import { useLoad } from "../hooks/useLoad";
import { deletePlan, fetchPlans } from "../api/mealApi";
import { fetchSavedMeals } from "../api/savedMealApi";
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
  const plans = useLoad(fetchPlans, "Couldn't load your plans");
  const editor = usePlanEditor({
    onSaved: () => {
      toast.success("Plan saved.");
      plans.reload();
    },
  });
  const { draft, saving } = editor;
  const savedMeals = useLoad(fetchSavedMeals, "Couldn't load saved meals");
  const opening = useAction();
  const deleting = useAction();
  const [doomed, setDoomed] = useState(null);

  useEffect(() => {
    if (opening.error) toast.error(opening.error);
  }, [opening.error]);
  useEffect(() => {
    if (deleting.error) toast.error(deleting.error);
  }, [deleting.error]);

  const open = (planId) => opening.run(() => editor.open(planId), { key: planId, context: "Couldn't open the plan" });

  const remove = async () => {
    await deleting.run(
      async () => {
        await deletePlan(doomed.id);
        await plans.reload();
      },
      { key: doomed.id, context: `Couldn't delete ${doomed.name}` }
    );
    setDoomed(null);
  };

  const totals = { calories: 0, proteins: 0, carbs: 0, fats: 0 };
  for (const item of draft?.items ?? []) {
    const nutrients = itemNutrients(item);
    for (const key of Object.keys(totals)) totals[key] += nutrients[key];
  }

  const nameError = saving.error?.field === "name" ? saving.error.message : "";

  return (
    <div className="plan-default plan-body">
      <PageHeader
        title="Diet plans"
        context="Plan your meals for a day and see what they add up to."
        actions={
          !draft && (
            <Button onClick={editor.start}>
              <Plus size={16} aria-hidden="true" /> Add a New Plan
            </Button>
          )
        }
      />

      {!draft && (
        <div className="plan-list">
          <Loader state={plans} skeleton={<SkeletonCard cards={3} />} label="Loading your plans">
            {(list) =>
              list.length === 0 ? (
                <EmptyState title="No meal plans found." icon={UtensilsCrossed}>
                  <Button variant="secondary" onClick={editor.start}>
                    Create your first plan
                  </Button>
                </EmptyState>
              ) : (
                <div className="plan-default plan-main-section-body">
                  {list.map((plan) => (
                    <Plans
                      key={plan.id}
                      calories={plan.calories}
                      proteins={plan.proteins}
                      carbs={plan.carbs}
                      created={plan.createdAt}
                      planId={plan.id}
                      planName={plan.name}
                      opening={opening.pending === plan.id}
                      pending={deleting.pending === plan.id}
                      deletePlan={() => setDoomed(plan)}
                      onClick={() => open(plan.id)}
                      onView={() => navigate(`/insights/${plan.id}`)}
                    />
                  ))}
                </div>
              )
            }
          </Loader>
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
                aria-invalid={nameError ? true : undefined}
                aria-describedby={nameError ? "plan-name-error" : undefined}
                maxLength={200}
                className="plan-default plan-name"
              />
              <FieldError id="plan-name-error">{nameError}</FieldError>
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
            saving={saving.pending}
            error={nameError ? null : saving.error}
            onSave={editor.save}
            onCancel={editor.close}
          />
        </>
      )}

      {doomed && (
        <ConfirmDialog
          title={`Delete ${doomed.name}?`}
          message="The plan and its foods are removed. This cannot be undone."
          pending={Boolean(deleting.pending)}
          onConfirm={remove}
          onClose={() => setDoomed(null)}
        />
      )}
    </div>
  );
}

export default DietPlan;
