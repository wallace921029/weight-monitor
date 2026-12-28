// The colours of each palette are defined in index.css
export const PALETTES = ["lime", "green", "orange"] as const;

export type Palette = (typeof PALETTES)[number];

export function getPalette(): Palette {
  const saved = localStorage.getItem("color");
  return PALETTES.find((item) => item === saved) ?? "lime";
}

export function applyPalette(palette: Palette) {
  document.documentElement.dataset.palette = palette;
}

// Only an explicit choice is remembered, so others follow the default
export function choosePalette(palette: Palette) {
  localStorage.setItem("color", palette);
  applyPalette(palette);
}
