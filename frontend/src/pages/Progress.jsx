import { useCallback, useState } from "react";
import Sidebar from "../components/ui/Sidebar";
import LoadState from "../components/ui/LoadState";
import ProgressChart from "../components/progress/ProgressChart";
import { useLoad } from "../hooks/useLoad";
import { deleteWeight, fetchProgress, logWeight } from "../api/progressApi";
import { errorMessage } from "../api/client";
import { localDate } from "../utils/dates";
import "../styles/Panels.css";

export default function Progress() {
  const [days, setDays] = useState(90);
  const [form, setForm] = useState(() => ({ date: localDate(), weight: "" }));
  const [status, setStatus] = useState({
    saving: false,
    error: "",
    success: "",
  });

  const load = useCallback(() => fetchProgress(localDate(), days), [days]);
  const { data, error, reload } = useLoad(load, "Could not load your progress.");

  const set = (key) => (e) => {
    setStatus({ saving: false, error: "", success: "" });
    setForm({ ...form, [key]: e.target.value });
  };

  const run = async (action, success) => {
    setStatus({ saving: true, error: "", success: "" });
    try {
      await action();
      await reload();
      setStatus({ saving: false, error: "", success });
    } catch (err) {
      setStatus({ saving: false, error: errorMessage(err), success: "" });
    }
  };

  const submit = (e) => {
    e.preventDefault();
    run(async () => {
      await logWeight(form.date, form.weight === "" ? null : Number(form.weight));
      setForm((current) => ({ ...current, weight: "" }));
    }, "Weight saved.");
  };

  const series = (rows, key) => (rows ?? []).map((row) => ({ date: row.date, value: row[key] }));

  return (
    <div className="panel-page">
      <Sidebar />
      <main className="panels">
        <h1>Progress</h1>

        <section className="panel" aria-labelledby="weight-title">
          <h2 id="weight-title">Log your weight</h2>
          <form onSubmit={submit} aria-label="Log weight" noValidate>
            <div className="toolbar">
              <label className="field">
                Date
                <input type="date" value={form.date} max={localDate()} onChange={set("date")} />
              </label>
              <label className="field">
                Weight (kg)
                <input type="number" min="30" max="300" step="0.1" value={form.weight} onChange={set("weight")} />
              </label>
              <button type="submit" className="submit" disabled={status.saving}>
                Save weight
              </button>
            </div>
          </form>
          {status.error && <div className="error-text">{status.error}</div>}
          {status.success && (
            <div className="success-text" role="status">
              {status.success}
            </div>
          )}
        </section>

        <section className="panel" aria-label="Charts">
          <label className="field">
            Period
            <select value={days} onChange={(e) => setDays(Number(e.target.value))}>
              <option value={30}>Last 30 days</option>
              <option value={90}>Last 90 days</option>
              <option value={365}>Last year</option>
            </select>
          </label>
          <LoadState data={data} error={error} onRetry={reload} />
          {data && (
            <>
              <ProgressChart title="Weight" unit="kg" type="line" data={series(data.weights, "weight")} />
              {data.weights.length > 0 && (
                <details>
                  <summary>Remove a weight</summary>
                  <ul className="rows">
                    {data.weights.map((w) => (
                      <li key={w.id}>
                        {w.date}: {w.weight} kg
                        <button
                          type="button"
                          className="link-button"
                          aria-label={`Delete weight for ${w.date}`}
                          onClick={() => run(() => deleteWeight(w.id), "Weight deleted.")}
                        >
                          Delete
                        </button>
                      </li>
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
            </>
          )}
        </section>

        {data && (
          <section className="panel" aria-labelledby="records-title">
            <h2 id="records-title">Personal records</h2>
            {data.records.length === 0 ? (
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
                    {data.records.map((r) => (
                      <tr key={r.exercise}>
                        <td style={{ textTransform: "capitalize" }}>{r.exercise}</td>
                        <td>{r.weight > 0 ? `${r.weight} kg × ${r.reps ?? "?"}` : `${r.reps} reps`}</td>
                        <td>{r.date}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
