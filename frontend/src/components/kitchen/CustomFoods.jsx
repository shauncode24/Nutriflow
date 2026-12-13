import { useEffect, useRef, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import Button, { IconButton } from "../ui/Button";
import Card from "../ui/Card";
import Field from "../ui/Field";
import { ConfirmDialog } from "../ui/Dialog";
import { FormAlert } from "../ui/errors";
import { Loader, RowPending, SkeletonRow } from "../ui/loading";
import { focusInvalid } from "../ui/focusInvalid";
import { toast } from "../ui/toast";
import { useAction } from "../../hooks/useAction";
import { useLoad } from "../../hooks/useLoad";
import { createCustomFood, deleteCustomFood, fetchCustomFoods, updateCustomFood } from "../../api/customFoodApi";
import { checkFields } from "../../utils/checkFields";

const NUMBERS = [
  ["calories", "Calories (kcal)", "the calories"],
  ["proteins", "Protein (g)", "the protein"],
  ["carbs", "Carbs (g)", "the carbs"],
  ["fats", "Fat (g)", "the fat"],
  ["fibre", "Fibre (g, optional)"],
  ["iron", "Iron (mg, optional)"],
];
const EMPTY = {
  name: "",
  basis: "serving",
  servingUnit: "",
  servingGrams: "",
  ...Object.fromEntries(NUMBERS.map(([key]) => [key, ""])),
};

const rulesFor = (basis) => ({
  name: { label: "a name", required: true, minLength: 2 },
  servingUnit: { required: basis === "serving", message: "Name the serving." },
  servingGrams: { min: 1, max: 2000 },
  ...Object.fromEntries(
    NUMBERS.map(([key, , label]) => [key, { label, required: Boolean(label), min: 0, max: key === "iron" ? 1000 : 5000 }])
  ),
});

const toForm = (food) => Object.fromEntries(Object.keys(EMPTY).map((key) => [key, String(food[key] ?? "")]));
const number = (value) => (value === "" ? null : Number(value));

export default function CustomFoods({ onChanged }) {
  const foods = useLoad(fetchCustomFoods, "Couldn't load your foods");
  const [form, setForm] = useState(EMPTY);
  // The ID of the food being edited.
  const [editing, setEditing] = useState(null);
  const [errors, setErrors] = useState({});
  const [doomed, setDoomed] = useState(null);
  const saving = useAction();
  const deleting = useAction();
  const formRef = useRef(null);

  useEffect(() => {
    if (deleting.error) toast.error(deleting.error);
  }, [deleting.error]);

  // What the server says about one input goes under it.
  const serverField = saving.error?.field && saving.error.field in EMPTY ? saving.error.field : null;
  const errorFor = (key) => errors[key] ?? (serverField === key ? saving.error.message : undefined);
  useEffect(() => {
    if (serverField) focusInvalid(formRef.current);
  }, [serverField]);

  const set = (key) => (e) => {
    saving.reset();
    setErrors((current) => ({ ...current, [key]: undefined }));
    setForm({ ...form, [key]: e.target.value });
  };

  const reset = () => {
    setForm(EMPTY);
    setEditing(null);
    setErrors({});
    saving.reset();
  };

  const changed = async () => {
    await foods.reload();
    onChanged();
  };

  const submit = (e) => {
    e.preventDefault();
    const found = checkFields(rulesFor(form.basis), form);
    setErrors(found);
    if (Object.keys(found).length) return focusInvalid(formRef.current);

    const food = {
      ...form,
      servingUnit: form.servingUnit.trim() || null,
      servingGrams: number(form.servingGrams),
      ...Object.fromEntries(NUMBERS.map(([key]) => [key, number(form[key])])),
    };
    return saving.run(
      async () => {
        if (editing) await updateCustomFood(editing, food);
        else await createCustomFood(food);
        reset();
        toast.success("Food saved.");
        await changed();
      },
      { context: "Couldn't save the food" }
    );
  };

  const remove = async () => {
    const food = doomed;
    await deleting.run(
      async () => {
        await deleteCustomFood(food.id);
        if (editing === food.id) reset();
        toast.success("Food deleted.");
        await changed();
      },
      { key: food.id, context: `Couldn't delete ${food.name}` }
    );
    setDoomed(null);
  };

  return (
    <Card title="My foods">
      <p className="info-text">Only you can see these. Search for them like any other food.</p>

      <form ref={formRef} onSubmit={submit} aria-label="Food details" noValidate className="card-form">
        <div className="fields">
          <Field label="Food name" error={errorFor("name")}>
            <input value={form.name} onChange={set("name")} maxLength={100} />
          </Field>
          <Field label="Figures are per">
            <select value={form.basis} onChange={set("basis")}>
              <option value="serving">serving</option>
              <option value="100g">100 g</option>
            </select>
          </Field>
          <Field label={`Serving name${form.basis === "100g" ? " (optional)" : ""}`} error={errorFor("servingUnit")}>
            <input value={form.servingUnit} onChange={set("servingUnit")} placeholder="bowl, piece…" maxLength={30} />
          </Field>
          <Field
            label={`Serving weight in g${form.basis === "serving" ? " (optional)" : ""}`}
            error={errorFor("servingGrams")}
          >
            <input type="number" min="1" step="any" value={form.servingGrams} onChange={set("servingGrams")} />
          </Field>
          {NUMBERS.map(([key, label]) => (
            <Field label={label} key={key} error={errorFor(key)}>
              <input type="number" min="0" step="any" value={form[key]} onChange={set(key)} />
            </Field>
          ))}
        </div>
        {!serverField && <FormAlert error={saving.error} />}
        <div className="toolbar">
          <Button type="submit" pending={saving.pending}>
            {editing ? "Update food" : "Save food"}
          </Button>
          {editing && (
            <Button variant="ghost" onClick={reset}>
              Cancel
            </Button>
          )}
        </div>
      </form>

      <Loader state={foods} skeleton={<SkeletonRow />} label="Loading your foods">
        {(list) =>
          list.length === 0 ? (
            <p className="info-text">No foods of your own yet.</p>
          ) : (
            <ul className="rows">
              {list.map((food) => (
                <RowPending key={food.id} pending={deleting.pending === food.id}>
                  <span>
                    <strong>{food.name}</strong> — {food.calories} kcal per{" "}
                    {food.basis === "serving" ? food.servingUnit : "100 g"}
                  </span>
                  <span className="row-actions">
                    <IconButton
                      label={`Edit ${food.name}`}
                      icon={Pencil}
                      onClick={() => {
                        reset();
                        setForm(toForm(food));
                        setEditing(food.id);
                      }}
                    />
                    <IconButton label={`Delete ${food.name}`} icon={Trash2} onClick={() => setDoomed(food)} />
                  </span>
                </RowPending>
              ))}
            </ul>
          )
        }
      </Loader>

      {doomed && (
        <ConfirmDialog
          title={`Delete ${doomed.name}?`}
          message="It is also removed from your saved meals."
          pending={Boolean(deleting.pending)}
          onConfirm={remove}
          onClose={() => setDoomed(null)}
        />
      )}
    </Card>
  );
}
