import { useEffect, useState } from "react";
import { Pencil, Trash2, X } from "lucide-react";
import FoodEntryForm from "../diet/FoodEntryForm";
import Button, { IconButton } from "../ui/Button";
import Card from "../ui/Card";
import Field from "../ui/Field";
import { ConfirmDialog } from "../ui/Dialog";
import { FormAlert } from "../ui/errors";
import { Loader, RowPending, SkeletonRow } from "../ui/loading";
import { toast } from "../ui/toast";
import { useAction } from "../../hooks/useAction";
import { useLoad } from "../../hooks/useLoad";
import { createSavedMeal, deleteSavedMeal, fetchSavedMeals, updateSavedMeal } from "../../api/savedMealApi";
import { invalid } from "../../utils/errors";

const EMPTY = { id: null, name: "", items: [] };

let nextKey = 0;
const withKey = (item) => ({ ...item, key: ++nextKey });

export default function SavedMeals({ version }) {
  const meals = useLoad(fetchSavedMeals, "Couldn't load saved meals");
  const { reload } = meals;
  const [draft, setDraft] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [doomed, setDoomed] = useState(null);
  const saving = useAction();
  const deleting = useAction();

  useEffect(() => {
    if (deleting.error) toast.error(deleting.error);
  }, [deleting.error]);

  // The foods above have changed.
  useEffect(() => {
    if (version) reload();
  }, [version, reload]);

  const change = (update) => {
    saving.reset();
    setDraft(update);
  };

  const reset = () => {
    setDraft(EMPTY);
    setEditing(null);
    saving.reset();
  };

  const submitItem = (entry) => {
    change((d) => ({
      ...d,
      items: editing
        ? d.items.map((i) => (i.key === editing.key ? { ...i, ...entry } : i))
        : [...d.items, withKey(entry)],
    }));
    setEditing(null);
  };

  const save = () => {
    if (!draft.name.trim()) return saving.fail(invalid("Enter a name.", "name"));
    if (draft.items.length === 0) return saving.fail(invalid("Add at least one food."));
    const body = {
      name: draft.name,
      items: draft.items.map(({ foodId, quantity, unit }) => ({ foodId, quantity, unit })),
    };
    return saving.run(
      async () => {
        if (draft.id) await updateSavedMeal(draft.id, body);
        else await createSavedMeal(body);
        reset();
        toast.success("Meal saved.");
        await reload();
      },
      { context: "Couldn't save the meal" }
    );
  };

  const open = (meal) => {
    change({ id: meal.id, name: meal.name, items: meal.items.map(withKey) });
    setEditing(null);
  };

  const remove = async () => {
    const meal = doomed;
    await deleting.run(
      async () => {
        await deleteSavedMeal(meal.id);
        if (draft.id === meal.id) reset();
        toast.success("Meal deleted.");
        await reload();
      },
      { key: meal.id, context: `Couldn't delete ${meal.name}` }
    );
    setDoomed(null);
  };

  const nameError = saving.error?.field === "name" ? saving.error.message : "";

  return (
    <Card title="Saved meals">
      <p className="info-text">Name a set of foods, then add them all at once to a plan or your diary.</p>

      <Field label="Meal name" error={nameError}>
        <input
          value={draft.name}
          onChange={(e) => change({ ...draft, name: e.target.value })}
          onKeyDown={(e) => e.key === "Enter" && save()}
          maxLength={100}
        />
      </Field>
      <ul className="rows" aria-label="Foods in this meal">
        {draft.items.map((item) => (
          <li key={item.key}>
            <span>
              {item.name} ({item.quantity} {item.unit})
            </span>
            <span className="row-actions">
              <IconButton label={`Change ${item.name}`} icon={Pencil} onClick={() => setEditing(item)} />
              <IconButton
                label={`Remove ${item.name}`}
                icon={X}
                onClick={() => {
                  change((d) => ({ ...d, items: d.items.filter((i) => i.key !== item.key) }));
                  if (editing?.key === item.key) setEditing(null);
                }}
              />
            </span>
          </li>
        ))}
      </ul>
      <FoodEntryForm
        key={editing?.key ?? "new"}
        label="Food for the saved meal"
        editing={editing}
        onSubmit={submitItem}
        onCancel={editing && (() => setEditing(null))}
      />
      {!nameError && <FormAlert error={saving.error} />}
      <div className="toolbar">
        <Button pending={saving.pending} onClick={save}>
          {draft.id ? "Update meal" : "Save meal"}
        </Button>
        {(draft.id || draft.name || draft.items.length > 0) && (
          <Button variant="ghost" onClick={reset}>
            Clear
          </Button>
        )}
      </div>

      <Loader state={meals} skeleton={<SkeletonRow />} label="Loading saved meals">
        {(list) =>
          list.length === 0 ? (
            <p className="info-text">No saved meals yet.</p>
          ) : (
            <ul className="rows">
              {list.map((meal) => (
                <RowPending key={meal.id} pending={deleting.pending === meal.id}>
                  <span>
                    <strong>{meal.name}</strong> — {Math.round(meal.calories)} kcal:{" "}
                    {meal.items.map((i) => i.name).join(", ")}
                  </span>
                  <span className="row-actions">
                    <IconButton label={`Edit ${meal.name}`} icon={Pencil} onClick={() => open(meal)} />
                    <IconButton label={`Delete ${meal.name}`} icon={Trash2} onClick={() => setDoomed(meal)} />
                  </span>
                </RowPending>
              ))}
            </ul>
          )
        }
      </Loader>

      {doomed && (
        <ConfirmDialog
          title={`Delete the saved meal ${doomed.name}?`}
          message="Plans and diary days that already use it are not changed."
          pending={Boolean(deleting.pending)}
          onConfirm={remove}
          onClose={() => setDoomed(null)}
        />
      )}
    </Card>
  );
}
