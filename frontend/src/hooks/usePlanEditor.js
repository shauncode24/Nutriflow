import { useEffect, useState } from "react";
import { createPlan, fetchPlan, updatePlan } from "../api/mealApi";
import { errorMessage } from "../api/client";
import { useUser } from "./useUser";

export const MEALS = ["Breakfast", "Lunch", "Dinner", "Snack"];
const NUTRIENTS = ["calories", "proteins", "carbs", "fats"];

let nextKey = 0;
const newKey = () => `${Date.now()}-${nextKey++}`;

// The same sum the server does on save, so the totals match before and after.
export function itemNutrients(item) {
  const { saved, food, quantity, unit, foodId } = item;
  if (saved && saved.foodId === foodId && saved.unit === unit && saved.quantity === quantity) return saved;
  const basis = food && (unit === "g" ? food.per100g : unit === food.servingUnit ? food.serving : null);
  const factor = basis ? (unit === "g" ? quantity / 100 : quantity) : saved ? quantity / saved.quantity : 0;
  const source = basis || saved || {};
  return Object.fromEntries(NUTRIENTS.map((key) => [key, (source[key] ?? 0) * factor]));
}

const fromSaved = (item) => ({
  key: newKey(),
  id: item.id,
  foodId: item.foodId,
  food: item.food,
  name: item.name,
  mealType: item.mealType,
  quantity: item.quantity,
  unit: item.unit,
  saved: {
    foodId: item.foodId,
    quantity: item.quantity,
    unit: item.unit,
    ...Object.fromEntries(NUTRIENTS.map((key) => [key, item[key]])),
  },
});

// The unsaved plan lives here, with a copy in localStorage so a refresh does not lose it.
export function usePlanEditor({ onSaved }) {
  const { id: userId } = useUser();
  const storageKey = `nutriflow.draft.${userId}`;
  const [draft, setDraft] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(storageKey));
    } catch {
      return null;
    }
  });
  const [status, setStatus] = useState({ saving: false, error: "" });

  useEffect(() => {
    if (draft) localStorage.setItem(storageKey, JSON.stringify(draft));
    else localStorage.removeItem(storageKey);
  }, [draft, storageKey]);

  const change = (update) => {
    setStatus({ saving: false, error: "" });
    setDraft((current) => current && update(current));
  };

  const start = () => setDraft({ planId: null, name: "", items: [] });

  const open = async (planId) => {
    const plan = await fetchPlan(planId);
    setStatus({ saving: false, error: "" });
    setDraft({ planId: plan.id, name: plan.name, items: plan.items.map(fromSaved) });
  };

  const close = () => {
    setStatus({ saving: false, error: "" });
    setDraft(null);
  };

  const save = async () => {
    if (!draft.name.trim()) return setStatus({ saving: false, error: "Enter a plan name." });
    if (draft.items.length === 0) return setStatus({ saving: false, error: "Add at least one food." });

    setStatus({ saving: true, error: "" });
    const body = {
      name: draft.name,
      items: draft.items.map(({ id, foodId, mealType, quantity, unit }) => ({ id, foodId, mealType, quantity, unit })),
    };
    try {
      if (draft.planId) await updatePlan(draft.planId, body);
      else await createPlan(body);
      close();
      onSaved();
    } catch (err) {
      // The draft is kept, so nothing typed is lost.
      setStatus({ saving: false, error: errorMessage(err, "Could not save the plan. Please try again.") });
    }
  };

  return {
    draft,
    status,
    start,
    open,
    close,
    save,
    setName: (name) => change((d) => ({ ...d, name })),
    addItem: (item) => change((d) => ({ ...d, items: [...d.items, { ...item, key: newKey() }] })),
    replaceItem: (key, item) =>
      change((d) => ({ ...d, items: d.items.map((i) => (i.key === key ? { ...i, ...item } : i)) })),
    removeItem: (key) => change((d) => ({ ...d, items: d.items.filter((i) => i.key !== key) })),
  };
}
