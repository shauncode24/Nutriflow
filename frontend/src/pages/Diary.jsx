import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Pencil, Trash2 } from "lucide-react";
import FoodEntryForm from "../components/diet/FoodEntryForm";
import SavedMealPicker from "../components/diet/SavedMealPicker";
import DayTotals from "../components/diary/DayTotals";
import Suggestions from "../components/diary/Suggestions";
import Button, { IconButton } from "../components/ui/Button";
import Card from "../components/ui/Card";
import Field from "../components/ui/Field";
import PageHeader from "../components/ui/PageHeader";
import { FormAlert, SectionError } from "../components/ui/errors";
import { Loader, RowPending, SkeletonFigure, SkeletonRow } from "../components/ui/loading";
import { toast } from "../components/ui/toast";
import { useAction } from "../hooks/useAction";
import { useLoad } from "../hooks/useLoad";
import { MEALS } from "../hooks/usePlanEditor";
import { addSavedMealToDiary, addToDiary, copyPlan, deleteEntry, fetchDay, updateEntry } from "../api/diaryApi";
import { fetchPlans } from "../api/mealApi";
import { fetchSavedMeals } from "../api/savedMealApi";
import { addDays, localDate, parseDate } from "../utils/dates";

// The meal it probably is now.
const mealNow = () => {
  const hour = new Date().getHours();
  if (hour < 11) return "Breakfast";
  if (hour < 16) return "Lunch";
  return hour < 19 ? "Snack" : "Dinner";
};

export default function Diary() {
  const [date, setDate] = useState(() => localDate());
  const [meal, setMeal] = useState(mealNow);
  const [editing, setEditing] = useState(null);
  const [planId, setPlanId] = useState("");
  const adding = useAction();
  const removing = useAction();

  const loadDay = useCallback(() => fetchDay(date), [date]);
  const day = useLoad(loadDay, "Couldn't load your diary");
  const plans = useLoad(fetchPlans, "Couldn't load your plans");
  const savedMeals = useLoad(fetchSavedMeals, "Couldn't load saved meals");
  const { reload } = day;

  // The entry is still there, so trying again is possible from its own button.
  useEffect(() => {
    if (removing.error) toast.error(removing.error);
  }, [removing.error]);

  const goTo = (next) => {
    // The date box is empty while a date is being typed.
    if (!next) return;
    setDate(next);
    setEditing(null);
    adding.reset();
  };

  const run = (key, action) =>
    adding.run(
      async () => {
        await action();
        await reload();
      },
      { key, context: "Couldn't add that" }
    );

  const remove = (entry) =>
    removing.run(
      async () => {
        await deleteEntry(entry.id);
        await reload();
      },
      { key: entry.id, context: `Couldn't delete ${entry.name}` }
    );

  // These throw, so the form keeps what was typed and shows the reason.
  const add = async ({ foodId, quantity, unit }, mealType = meal) => {
    await addToDiary(date, [{ foodId, mealType, quantity, unit }]);
    await reload();
  };

  const save = async (entry, { foodId, quantity, unit }) => {
    await updateEntry(entry.id, { foodId, mealType: entry.mealType, quantity, unit });
    await reload();
    setEditing(null);
  };

  const weekday = parseDate(date).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });

  return (
    <div className="stack">
      <PageHeader title="Food diary" context="What you ate, meal by meal." />

      <Card title={date === localDate() ? "Today" : weekday}>
        <div className="date-bar">
          <IconButton label="Previous day" icon={ChevronLeft} onClick={() => goTo(addDays(date, -1))} />
          <input type="date" value={date} onChange={(e) => goTo(e.target.value)} aria-label="Diary date" />
          <IconButton label="Next day" icon={ChevronRight} onClick={() => goTo(addDays(date, 1))} />
        </div>
        <Loader state={day} skeleton={<SkeletonFigure figures={6} />} label="Loading your diary">
          {(data) => <DayTotals day={data} />}
        </Loader>
      </Card>

      <Card title="Add what you ate">
        <Field label="Meal">
          <select value={meal} onChange={(e) => setMeal(e.target.value)}>
            {MEALS.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </Field>
        <FoodEntryForm key={date} label="Add food" onSubmit={add} />
        <SavedMealPicker
          label="Saved meal"
          state={savedMeals}
          pending={adding.pending === "meal"}
          onAdd={(saved) => run("meal", () => addSavedMealToDiary(date, saved.id, meal))}
        />
        {plans.error && <SectionError error={plans.error} onRetry={plans.reload} />}
        {plans.data?.length > 0 && (
          <div className="toolbar">
            <select value={planId} onChange={(e) => setPlanId(e.target.value)} aria-label="Plan to copy">
              <option value="">Meal plans…</option>
              {plans.data.map((plan) => (
                <option key={plan.id} value={plan.id}>
                  {plan.name}
                </option>
              ))}
            </select>
            <Button
              disabled={!planId}
              pending={adding.pending === "plan"}
              pendingLabel="Adding"
              onClick={() => run("plan", () => copyPlan(date, Number(planId)))}
            >
              Copy plan
            </Button>
          </div>
        )}
        <FormAlert error={adding.error} />
      </Card>

      {(day.data || day.loading) && (
        <Card title="Eaten">
          <Loader state={{ ...day, error: null }} skeleton={<SkeletonRow />} label="Loading what you ate">
            {(data) => (
              <>
                {data.entries.length === 0 && <p className="info-text">Nothing logged for this day yet.</p>}
                {MEALS.filter((m) => data.entries.some((e) => e.mealType === m)).map((m) => (
                  <div key={m}>
                    <h3>{m}</h3>
                    <ul className="rows">
                      {data.entries
                        .filter((entry) => entry.mealType === m)
                        .map((entry) => (
                          <RowPending key={entry.id} pending={removing.pending === entry.id}>
                            <span>
                              {entry.name} ({entry.quantity} {entry.unit}) — {Math.round(entry.calories)} kcal
                            </span>
                            <span className="row-actions">
                              <IconButton label={`Change ${entry.name}`} icon={Pencil} onClick={() => setEditing(entry.id)} />
                              <IconButton label={`Delete ${entry.name}`} icon={Trash2} onClick={() => remove(entry)} />
                            </span>
                            {editing === entry.id && (
                              <div className="wide">
                                <FoodEntryForm
                                  label={`Change ${entry.name}`}
                                  editing={entry}
                                  onSubmit={(change) => save(entry, change)}
                                  onCancel={() => setEditing(null)}
                                />
                              </div>
                            )}
                          </RowPending>
                        ))}
                    </ul>
                  </div>
                ))}
              </>
            )}
          </Loader>
        </Card>
      )}

      {day.data && <Suggestions date={date} day={day.data} meal={meal} onAdd={add} />}
    </div>
  );
}
