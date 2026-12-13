// Applies a chosen theme before the first paint, so the page never flashes the other one.
// A separate file, because the server's security policy blocks inline scripts.
try {
  const theme = localStorage.getItem("nutriflow.theme");
  if (theme === "light" || theme === "dark")
    document.documentElement.dataset.theme = theme;
} catch {
  // Storage can be blocked; the device setting then applies.
}
