export const THEMES = ["system", "light", "dark"] as const;

export type Theme = (typeof THEMES)[number];

const systemDark = matchMedia("(prefers-color-scheme: dark)");

export function getTheme(): Theme {
  const saved = localStorage.getItem("theme");
  return THEMES.find((item) => item === saved) ?? "system";
}

export const isDark = () =>
  document.documentElement.classList.contains("dark");

// index.html does the same before the first paint
export function applyTheme() {
  const theme = getTheme();
  const dark = theme === "dark" || (theme === "system" && systemDark.matches);
  document.documentElement.classList.toggle("dark", dark);
  // The colour of the browser chrome, matching --background
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", dark ? "#0b0d0c" : "#fbfcfa");
}

export function chooseTheme(theme: Theme) {
  if (theme === "system") localStorage.removeItem("theme");
  else localStorage.setItem("theme", theme);
  applyTheme();
}

systemDark.addEventListener("change", applyTheme);
