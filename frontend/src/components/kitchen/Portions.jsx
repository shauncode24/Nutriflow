import { useEffect, useRef, useState } from "react";
import Button from "../ui/Button";
import Card from "../ui/Card";
import Field from "../ui/Field";
import { FormAlert } from "../ui/errors";
import { Loader, SkeletonText } from "../ui/loading";
import { focusInvalid } from "../ui/focusInvalid";
import { toast } from "../ui/toast";
import { useAction } from "../../hooks/useAction";
import { useLoad } from "../../hooks/useLoad";
import { fetchPortions, savePortions } from "../../api/portionApi";
import { checkFields } from "../../utils/checkFields";

const RULES = { bowlGrams: { min: 50, max: 600 }, rotiGrams: { min: 15, max: 150 } };
const number = (value) => (value === "" ? null : Number(value));

export default function Portions({ onChanged }) {
  const portions = useLoad(fetchPortions, "Couldn't load your sizes");
  const [form, setForm] = useState({ bowlGrams: "", rotiGrams: "" });
  const [errors, setErrors] = useState({});
  const saving = useAction();
  const formRef = useRef(null);
  const { data } = portions;

  useEffect(() => {
    if (data) setForm({ bowlGrams: data.bowlGrams ?? "", rotiGrams: data.rotiGrams ?? "" });
  }, [data]);

  const serverField = saving.error?.field && saving.error.field in RULES ? saving.error.field : null;
  const errorFor = (key) => errors[key] ?? (serverField === key ? saving.error.message : undefined);

  const set = (key) => (e) => {
    saving.reset();
    setErrors((current) => ({ ...current, [key]: undefined }));
    setForm({ ...form, [key]: e.target.value });
  };

  const submit = (e) => {
    e.preventDefault();
    const found = checkFields(RULES, form);
    setErrors(found);
    if (Object.keys(found).length) return focusInvalid(formRef.current);
    return saving.run(
      async () => {
        await savePortions({ bowlGrams: number(form.bowlGrams), rotiGrams: number(form.rotiGrams) });
        toast.success("Sizes saved.");
        onChanged();
      },
      { context: "Couldn't save your sizes" }
    );
  };

  return (
    <Card title="My katori">
      <p className="info-text">
        Weigh what your bowl holds and one of your rotis, and dishes counted in bowls or rotis will match your kitchen.
        Leave a box empty for the usual size. Food already saved keeps its figures.
      </p>
      <Loader state={portions} skeleton={<SkeletonText lines={2} />} label="Loading your sizes">
        {() => (
          <form ref={formRef} onSubmit={submit} aria-label="My sizes" noValidate className="card-form">
            <div className="fields">
              <Field label="One bowl (g)" error={errorFor("bowlGrams")}>
                <input type="number" min="50" max="600" step="any" value={form.bowlGrams} onChange={set("bowlGrams")} />
              </Field>
              <Field label="One roti (g)" error={errorFor("rotiGrams")}>
                <input type="number" min="15" max="150" step="any" value={form.rotiGrams} onChange={set("rotiGrams")} />
              </Field>
            </div>
            {!serverField && <FormAlert error={saving.error} />}
            <div className="toolbar">
              <Button type="submit" pending={saving.pending}>
                Save sizes
              </Button>
            </div>
          </form>
        )}
      </Loader>
    </Card>
  );
}
