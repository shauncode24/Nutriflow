import { useCallback, useEffect, useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import ProgressChart from "../components/progress/ProgressChart";
import Button, { IconButton } from "../components/ui/Button";
import Card from "../components/ui/Card";
import Field from "../components/ui/Field";
import PageHeader from "../components/ui/PageHeader";
import { ErrorBoundary, FormAlert } from "../components/ui/errors";
import { Loader, RowPending, SkeletonChart } from "../components/ui/loading";
import { focusInvalid } from "../components/ui/focusInvalid";
import { toast } from "../components/ui/toast";
import { useAction } from "../hooks/useAction";
import { useLoad } from "../hooks/useLoad";
import { deleteWeight, fetchProgress, logWeight } from "../api/progressApi";
import { checkFields } from "../utils/checkFields";
import { localDate } from "../utils/dates";

const RULES = {
  date: { label: "a date", required: true },
  weight: { label: "your weight", required: true, min: 30, max: 300 },
};

const series = (rows, key) => rows.map((row) => ({ date: row.date, value: row[key] }));

export default function Progress() {
  const [days, setDays] = useState(90);
  const [form, setForm] = useState(() => ({ date: localDate(), weight: "" }));
  const [errors, setErrors] = useState({});
  const saving = useAction();
  const deleting = useAction();
  const formRef = useRef(null);

  const load = useCallback(() => fetchProgress(localDate(), days), [days]);
  const progress = useLoad(load, "Couldn't load your progress");

  useEffect(() => {
    if (deleting.error) toast.error(deleting.error);
  }, [deleting.error]);

  // The server calls the weight weightKg.
  const serverField = { weightKg: "weight", date: "date" }[saving.error?.field];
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
        await logWeight(form.date, Number(form.weight));
        setForm((current) => ({ ...current, weight: "" }));
        toast.success("Weight saved.");
        await progress.reload();
      },
      { context: "Couldn't save your weight" }
    );
  };

  const remove = (w) =>
    deleting.run(
      async () => {
        await deleteWeight(w.id);
        toast.success("Weight deleted.");
        await progress.reload();
      },
      { key: w.id, context: `Couldn't delete the weight for ${w.date}` }
    );

  return (
    <div className="stack">
      <PageHeader title="Progress" context="Weight, calories and training over time." />

      <Card title="Log your weight">
        <form ref={formRef} onSubmit={submit} aria-label="Log weight" noValidate className="card-form">
          <div className="fields">
            <Field label="Date" error={errorFor("date")}>
              <input type="date" value={form.date} max={localDate()} onChange={set("date")} />
            </Field>
            <Field label="Weight (kg)" error={errorFor("weight")}>
              <input type="number" min="30" max="300" step="0.1" value={form.weight} onChange={set("weight")} />
            </Field>
          </div>
          {!serverField && <FormAlert error={saving.error} />}
          <div className="toolbar">
            <Button type="submit" pending={saving.pending}>
              Save weight
            </Button>
          </div>
        </form>
      </Card>

      <Card aria-label="Charts">
        <Field label="Period">
          <select value={days} onChange={(e) => setDays(Number(e.target.value))}>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
            <option value={365}>Last year</option>
          </select>
        </Field>
        <Loader state={progress} skeleton={<SkeletonChart />} label="Loading your progress">
          {(data) => (
            <ErrorBoundary>
              <ProgressChart title="Weight" unit="kg" type="line" data={series(data.weights, "weight")} />
              {data.weights.length > 0 && (
                <details>
                  <summary>Remove a weight</summary>
                  <ul className="rows">
                    {data.weights.map((w) => (
                      <RowPending key={w.id} pending={deleting.pending === w.id}>
                        {w.date}: {w.weight} kg
                        <IconButton label={`Delete weight for ${w.date}`} icon={Trash2} onClick={() => remove(w)} />
                      </RowPending>
                    ))}
                  </ul>
                </details>
              )}
              <ProgressChart
                title="Calories eaten"
                unit="kcal"
                type="bar"
                data={series(data.calories, "calories")}
                target={data.targetCalories}
              />
              <ProgressChart title="Training volume" unit="kg" type="bar" data={series(data.volume, "volume")} />
            </ErrorBoundary>
          )}
        </Loader>
      </Card>

      {progress.data && (
        <Card title="Personal records">
          {progress.data.records.length === 0 ? (
            <p className="info-text">Log a workout to see your best sets.</p>
          ) : (
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>Exercise</th>
                    <th>Best set</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {progress.data.records.map((r) => (
                    <tr key={r.exercise}>
                      <td className="capitalize">{r.exercise}</td>
                      <td>{r.weight > 0 ? `${r.weight} kg × ${r.reps ?? "?"}` : `${r.reps} reps`}</td>
                      <td>{r.date}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
