import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Sidebar from "../components/ui/Sidebar";
import LoadState from "../components/ui/LoadState";
import { useLoad } from "../hooks/useLoad";
import { fetchProfile, saveProfile } from "../api/profileApi";
import { errorMessage } from "../api/client";
import { TARGET_LABELS } from "../utils/targets";
import "../styles/Panels.css";

const NUMBERS = [
  ["age", "Age (years)"],
  ["heightCm", "Height (cm)"],
  ["weightKg", "Weight (kg)"],
];
const CHOICES = [
  ["sex", "Sex", { female: "Female", male: "Male" }],
  [
    "activity",
    "Activity",
    {
      sedentary: "Little or no exercise",
      light: "Exercise 1–3 days a week",
      moderate: "Exercise 3–5 days a week",
      active: "Exercise 6–7 days a week",
      very_active: "Hard physical work or training",
    },
  ],
  ["goal", "Goal", { lose: "Lose weight", maintain: "Stay the same", gain: "Gain weight" }],
];
const EMPTY = {
  sex: "",
  age: "",
  heightCm: "",
  weightKg: "",
  activity: "",
  goal: "",
};
const number = (value) => (value === "" ? null : Number(value));

export default function Profile() {
  const { data, error, reload } = useLoad(fetchProfile);
  const [form, setForm] = useState(EMPTY);
  const [targets, setTargets] = useState(null);
  const [status, setStatus] = useState({
    saving: false,
    error: "",
    success: "",
  });

  useEffect(() => {
    if (!data) return;
    setForm(data.profile ?? EMPTY);
    setTargets(data.targets);
  }, [data]);

  const set = (key) => (e) => {
    setStatus({ saving: false, error: "", success: "" });
    setForm({ ...form, [key]: e.target.value });
  };

  const submit = async (e) => {
    e.preventDefault();
    setStatus({ saving: true, error: "", success: "" });
    try {
      const saved = await saveProfile({
        ...form,
        ...Object.fromEntries(NUMBERS.map(([key]) => [key, number(form[key])])),
      });
      setTargets(saved.targets);
      setStatus({ saving: false, error: "", success: "Profile saved." });
    } catch (err) {
      setStatus({ saving: false, error: errorMessage(err), success: "" });
    }
  };

  return (
    <div className="panel-page">
      <Sidebar />
      <main className="panels">
        <h1>Profile and Targets</h1>
        <section className="panel" aria-labelledby="about-title">
          <h2 id="about-title">About you</h2>
          <LoadState data={data} error={error} onRetry={reload} />
          {data && (
            <form onSubmit={submit} aria-label="Profile" noValidate className="panel-form">
              <div className="fields">
                {CHOICES.map(([key, label, options]) => (
                  <label className="field" key={key}>
                    {label}
                    <select value={form[key]} onChange={set(key)}>
                      <option value="" disabled>
                        Choose…
                      </option>
                      {Object.entries(options).map(([value, text]) => (
                        <option key={value} value={value}>
                          {text}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
                {NUMBERS.map(([key, label]) => (
                  <label className="field" key={key}>
                    {label}
                    <input type="number" min="0" step="any" value={form[key]} onChange={set(key)} />
                  </label>
                ))}
              </div>
              <div className="toolbar">
                <button type="submit" className="submit" disabled={status.saving}>
                  Save profile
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

        {targets && (
          <section className="panel" aria-labelledby="targets-title">
            <h2 id="targets-title">Your daily targets</h2>
            <div className="tiles">
              {TARGET_LABELS.map(([key, label, unit]) => (
                <div className="tile" key={key}>
                  {label}
                  <strong>
                    {targets[key]} {unit}
                  </strong>
                </div>
              ))}
            </div>
            <p className="info-text">
              Calories use the Mifflin–St Jeor formula. These are general guides, not medical advice.
            </p>
            <Link to="/diary" className="link-button">
              Open the food diary
            </Link>
          </section>
        )}
      </main>
    </div>
  );
}
