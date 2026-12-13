import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import Field from "../components/ui/Field";
import PageHeader from "../components/ui/PageHeader";
import ThemeSwitch from "../components/ui/ThemeSwitch";
import { FormAlert } from "../components/ui/errors";
import { Loader, SkeletonText } from "../components/ui/loading";
import { focusInvalid } from "../components/ui/focusInvalid";
import { toast } from "../components/ui/toast";
import { useAction } from "../hooks/useAction";
import { useLoad } from "../hooks/useLoad";
import { fetchProfile, saveProfile } from "../api/profileApi";
import { checkFields } from "../utils/checkFields";
import { TARGET_LABELS } from "../utils/targets";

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
const RULES = {
  sex: { required: true, message: "Choose female or male." },
  age: { label: "your age", required: true, min: 18, max: 100 },
  heightCm: { label: "your height", required: true, min: 100, max: 250 },
  weightKg: { label: "your weight", required: true, min: 30, max: 300 },
  activity: { required: true, message: "Choose an activity level." },
  goal: { required: true, message: "Choose a goal." },
};
const number = (value) => (value === "" ? null : Number(value));

export default function Profile() {
  const profile = useLoad(fetchProfile, "Couldn't load your profile");
  const [form, setForm] = useState(EMPTY);
  const [targets, setTargets] = useState(null);
  const [errors, setErrors] = useState({});
  const saving = useAction();
  const formRef = useRef(null);
  const { data } = profile;

  useEffect(() => {
    if (!data) return;
    setForm(data.profile ?? EMPTY);
    setTargets(data.targets);
  }, [data]);

  const serverField = saving.error?.field && saving.error.field in EMPTY ? saving.error.field : null;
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
        const saved = await saveProfile({
          ...form,
          ...Object.fromEntries(NUMBERS.map(([key]) => [key, number(form[key])])),
        });
        setTargets(saved.targets);
        toast.success("Profile saved.");
      },
      { context: "Couldn't save your profile" }
    );
  };

  return (
    <div className="stack">
      <PageHeader title="Profile and targets" context="Used to work out your daily targets." />

      <Card title="About you">
        <Loader state={profile} skeleton={<SkeletonText lines={6} />} label="Loading your profile">
          {() => (
            <form ref={formRef} onSubmit={submit} aria-label="Profile" noValidate className="card-form">
              <div className="fields">
                {CHOICES.map(([key, label, options]) => (
                  <Field label={label} key={key} error={errorFor(key)}>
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
                  </Field>
                ))}
                {NUMBERS.map(([key, label]) => (
                  <Field label={label} key={key} error={errorFor(key)}>
                    <input type="number" min="0" step="any" value={form[key]} onChange={set(key)} />
                  </Field>
                ))}
              </div>
              {!serverField && <FormAlert error={saving.error} />}
              <div className="toolbar">
                <Button type="submit" pending={saving.pending}>
                  Save profile
                </Button>
              </div>
            </form>
          )}
        </Loader>
      </Card>

      {targets && (
        <Card title="Your daily targets">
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
        </Card>
      )}

      <Card title="Appearance">
        <p className="info-text">Applies to this device as soon as you choose.</p>
        <ThemeSwitch />
      </Card>
    </div>
  );
}
