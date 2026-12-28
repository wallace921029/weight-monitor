// The colours of each palette are defined in index.css
export const PALETTES = [
  { value: "lime", label: "青柠" },
  { value: "green", label: "活力绿" },
  { value: "orange", label: "能量橙" },
] as const;

export type Palette = (typeof PALETTES)[number]["value"];

export function getPalette(): Palette {
  const saved = localStorage.getItem("color");
  return PALETTES.find((item) => item.value === saved)?.value ?? "lime";
}

export function applyPalette(palette: Palette) {
  document.documentElement.dataset.palette = palette;
}

// Only an explicit choice is remembered, so others follow the default
export function choosePalette(palette: Palette) {
  localStorage.setItem("color", palette);
  applyPalette(palette);
}
