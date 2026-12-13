import { useEffect, useState } from "react";
import LoadState from "../ui/LoadState";
import { useLoad } from "../../hooks/useLoad";
import { fetchPortions, savePortions } from "../../api/portionApi";
import { errorMessage } from "../../api/client";

const number = (value) => (value === "" ? null : Number(value));

export default function Portions({ onChanged }) {
  const { data, error, reload } = useLoad(fetchPortions);
  const [form, setForm] = useState({ bowlGrams: "", rotiGrams: "" });
  const [status, setStatus] = useState({
    saving: false,
    error: "",
    success: "",
  });

  useEffect(() => {
    if (data)
      setForm({
        bowlGrams: data.bowlGrams ?? "",
        rotiGrams: data.rotiGrams ?? "",
      });
  }, [data]);

  const set = (key) => (e) => {
    setStatus({ saving: false, error: "", success: "" });
    setForm({ ...form, [key]: e.target.value });
  };

  const submit = async (e) => {
    e.preventDefault();
    setStatus({ saving: true, error: "", success: "" });
    try {
      await savePortions({
        bowlGrams: number(form.bowlGrams),
        rotiGrams: number(form.rotiGrams),
      });
      setStatus({ saving: false, error: "", success: "Sizes saved." });
      onChanged();
    } catch (err) {
      setStatus({ saving: false, error: errorMessage(err), success: "" });
    }
  };

  return (
    <section className="panel" aria-labelledby="katori-title">
      <h2 id="katori-title">My katori</h2>
      <p className="info-text">
        Weigh what your bowl holds and one of your rotis, and dishes counted in bowls or rotis will match your kitchen.
        Leave a box empty for the usual size. Food already saved keeps its figures.
      </p>
      <LoadState data={data} error={error} onRetry={reload} />
      {data && (
        <form onSubmit={submit} aria-label="My sizes" noValidate>
          <div className="toolbar">
            <label className="field">
              One bowl (g)
              <input type="number" min="50" max="600" step="any" value={form.bowlGrams} onChange={set("bowlGrams")} />
            </label>
            <label className="field">
              One roti (g)
              <input type="number" min="15" max="150" step="any" value={form.rotiGrams} onChange={set("rotiGrams")} />
            </label>
            <button type="submit" className="submit" disabled={status.saving}>
              Save sizes
            </button>
          </div>
        </form>
      )}
      {status.error && <div className="error-text">{status.error}</div>}
      {status.success && (
        <div className="success-text" role="status">
          {status.success}
        </div>
      )}
    </section>
  );
}
