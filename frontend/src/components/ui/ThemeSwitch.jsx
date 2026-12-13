import { useEffect, useId, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { saveTheme, storedTheme, THEME_EVENT } from "../../utils/theme";

const CHOICES = [
  ["system", "System", Monitor],
  ["light", "Light", Sun],
  ["dark", "Dark", Moon],
];

// `compact` shows the icons only.
export default function ThemeSwitch({ compact = false }) {
  const [theme, setTheme] = useState(storedTheme);
  const name = useId();

  // Another switch, or another tab, may change it.
  useEffect(() => {
    const read = () => setTheme(storedTheme());
    window.addEventListener("storage", read);
    window.addEventListener(THEME_EVENT, read);
    return () => {
      window.removeEventListener("storage", read);
      window.removeEventListener(THEME_EVENT, read);
    };
  }, []);

  return (
    <fieldset className={compact ? "theme-switch compact" : "theme-switch"}>
      <legend className="sr-only">Theme</legend>
      {CHOICES.map(([value, label, Icon]) => (
        <label key={value} title={label}>
          <input
            type="radio"
            className="sr-only"
            name={name}
            value={value}
            checked={theme === value}
            onChange={() => saveTheme(value)}
          />
          <Icon size={16} aria-hidden="true" />
          <span className={compact ? "sr-only" : undefined}>{label}</span>
        </label>
      ))}
    </fieldset>
  );
}
