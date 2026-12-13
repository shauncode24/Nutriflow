import { useEffect, useState } from "react";
import { saveTheme, storedTheme } from "../../utils/theme";

export default function ThemeSwitch() {
  const [theme, setTheme] = useState(storedTheme);

  // Another tab may change it.
  useEffect(() => {
    const read = () => setTheme(storedTheme());
    window.addEventListener("storage", read);
    return () => window.removeEventListener("storage", read);
  }, []);

  return (
    <select
      className="theme-switch"
      aria-label="Theme"
      value={theme}
      onChange={(e) => {
        setTheme(e.target.value);
        saveTheme(e.target.value);
      }}
    >
      <option value="system">System</option>
      <option value="light">Light</option>
      <option value="dark">Dark</option>
    </select>
  );
}
