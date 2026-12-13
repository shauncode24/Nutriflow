// "system" follows the device; "light" and "dark" override it. theme-init.js reads the same key.
const KEY = "nutriflow.theme";
export const THEME_EVENT = "nutriflow:theme";
const isChoice = (value) => value === "light" || value === "dark";

export function storedTheme() {
  try {
    const value = localStorage.getItem(KEY);
    return isChoice(value) ? value : "system";
  } catch {
    return "system";
  }
}

// The browser's own bars take the page colour.
export function syncThemeColor() {
  let meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) {
    meta = document.head.appendChild(document.createElement("meta"));
    meta.name = "theme-color";
  }
  meta.content = getComputedStyle(document.body).backgroundColor;
}

export function applyTheme(theme) {
  if (isChoice(theme)) document.documentElement.dataset.theme = theme;
  else delete document.documentElement.dataset.theme;
  syncThemeColor();
}

export function saveTheme(theme) {
  try {
    if (isChoice(theme)) localStorage.setItem(KEY, theme);
    else localStorage.removeItem(KEY);
  } catch {
    // Not remembered, but still applied.
  }
  applyTheme(theme);
  // Other switches on this page.
  window.dispatchEvent(new Event(THEME_EVENT));
}

// Keeps up with changes made in other tabs and by the device.
export function watchTheme() {
  syncThemeColor();
  window.addEventListener(
    "storage",
    (event) => event.key === KEY && applyTheme(storedTheme()),
  );
  window
    .matchMedia("(prefers-color-scheme: dark)")
    .addEventListener("change", syncThemeColor);
}
