import { useCallback, useState } from "react";
import Sidebar from "../components/ui/Sidebar";
import LoadState from "../components/ui/LoadState";
import FoodEntryForm from "../components/diet/FoodEntryForm";
import SavedMealPicker from "../components/diet/SavedMealPicker";
import DayTotals from "../components/diary/DayTotals";
import Suggestions from "../components/diary/Suggestions";
import { useLoad } from "../hooks/useLoad";
import { MEALS } from "../hooks/usePlanEditor";
import { addSavedMealToDiary, addToDiary, copyPlan, deleteEntry, fetchDay, updateEntry } from "../api/diaryApi";
import { fetchPlans } from "../api/mealApi";
import { fetchSavedMeals } from "../api/savedMealApi";
import { errorMessage } from "../api/client";
import { addDays, localDate, parseDate } from "../utils/dates";
import "../styles/Panels.css";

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
  const [status, setStatus] = useState({ busy: false, error: "" });

  const loadDay = useCallback(() => fetchDay(date), [date]);
  const { data: day, error, reload } = useLoad(loadDay, "Could not load your diary.");
  const { data: plans } = useLoad(fetchPlans);
  const { data: savedMeals } = useLoad(fetchSavedMeals);

  const goTo = (next) => {
    // The date box is empty while a date is being typed.
    if (!next) return;
    setDate(next);
    setEditing(null);
    setStatus({ busy: false, error: "" });
  };

  const run = async (action) => {
    setStatus({ busy: true, error: "" });
    try {
      await action();
      await reload();
      setStatus({ busy: false, error: "" });
    } catch (err) {
      setStatus({ busy: false, error: errorMessage(err) });
    }
  };

  // These throw, so the form keeps what was typed and shows the reason.
  const add = async ({ foodId, quantity, unit }, mealType = meal) => {
    await addToDiary(date, [{ foodId, mealType, quantity, unit }]);
    await reload();
  };

  const save = async (entry, { foodId, quantity, unit }) => {
    await updateEntry(entry.id, {
      foodId,
      mealType: entry.mealType,
      quantity,
      unit,
    });
    await reload();
    setEditing(null);
  };

  const weekday = parseDate(date).toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <div className="panel-page">
      <Sidebar />
      <main className="panels">
        <h1>Food Diary</h1>

        <section className="panel" aria-labelledby="day-title">
          <h2 id="day-title">{date === localDate() ? "Today" : weekday}</h2>
          <div className="toolbar">
            <button type="button" className="submit" onClick={() => goTo(addDays(date, -1))} aria-label="Previous day">
              ‹
            </button>
            <input type="date" value={date} onChange={(e) => goTo(e.target.value)} aria-label="Diary date" />
            <button type="button" className="submit" onClick={() => goTo(addDays(date, 1))} aria-label="Next day">
              ›
            </button>
          </div>
          <LoadState data={day} error={error} onRetry={reload} />
          {day && <DayTotals day={day} />}
        </section>

        <section className="panel" aria-labelledby="add-title">
          <h2 id="add-title">Add what you ate</h2>
          <label className="field">
            Meal
            <select value={meal} onChange={(e) => setMeal(e.target.value)}>
              {MEALS.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
          <FoodEntryForm key={date} label="Add food" onSubmit={add} />
          <SavedMealPicker
            label="Saved meal"
            meals={savedMeals}
            onAdd={(saved) => run(() => addSavedMealToDiary(date, saved.id, meal))}
          />
          {plans?.length > 0 && (
            <div className="toolbar">
              <select value={planId} onChange={(e) => setPlanId(e.target.value)} aria-label="Plan to copy">
                <option value="">Meal plans…</option>
                {plans.map((plan) => (
                  <option key={plan.id} value={plan.id}>
                    {plan.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="submit"
                disabled={!planId || status.busy}
                onClick={() => run(() => copyPlan(date, Number(planId)))}
              >
                Copy plan
              </button>
            </div>
          )}
          {status.error && <div className="error-text">{status.error}</div>}
        </section>

        {day && (
          <section className="panel" aria-labelledby="eaten-title">
            <h2 id="eaten-title">Eaten</h2>
            {day.entries.length === 0 && <p className="info-text">Nothing logged for this day yet.</p>}
            {MEALS.filter((m) => day.entries.some((e) => e.mealType === m)).map((m) => (
              <div key={m}>
                <h3>{m}</h3>
                <ul className="rows">
                  {day.entries
                    .filter((entry) => entry.mealType === m)
                    .map((entry) => (
                      <li key={entry.id}>
                        <span>
                          {entry.name} ({entry.quantity} {entry.unit}) — {Math.round(entry.calories)} kcal
                        </span>
                        <span>
                          <button
                            type="button"
                            className="link-button"
                            aria-label={`Change ${entry.name}`}
                            onClick={() => setEditing(entry.id)}
                          >
                            Change
                          </button>
                          <button
                            type="button"
                            className="link-button"
                            aria-label={`Delete ${entry.name}`}
                            disabled={status.busy}
                            onClick={() => run(() => deleteEntry(entry.id))}
                          >
                            Delete
                          </button>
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
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </section>
        )}

        {day && <Suggestions date={date} day={day} meal={meal} onAdd={add} />}
      </main>
    </div>
  );
}
