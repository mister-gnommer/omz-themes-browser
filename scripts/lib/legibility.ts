import type { Color, ColorPair } from "./facts.ts";

export type Mode = "light" | "dark";
/** RGB hex values for ANSI indices 0–15. */
export type Ansi16 = readonly string[];
/** A reference palette; `light`/`dark` differ only for terminals that switch palettes with the theme. */
export type Palette = { name: string; light: Ansi16; dark: Ansi16 };

export const THRESHOLD = 3;

const XTERM: Ansi16 = [
  "#000000", "#cd0000", "#00cd00", "#cdcd00", "#0000ee", "#cd00cd", "#00cdcd", "#e5e5e5",
  "#7f7f7f", "#ff0000", "#00ff00", "#ffff00", "#5c5cff", "#ff00ff", "#00ffff", "#ffffff",
];
// GNOME Terminal's "Tango" built-in scheme.
const TANGO: Ansi16 = [
  "#2e3436", "#cc0000", "#4e9a06", "#c4a000", "#3465a4", "#75507b", "#06989a", "#d3d7cf",
  "#555753", "#ef2929", "#8ae234", "#fce94f", "#729fcf", "#ad7fa8", "#34e2e2", "#eeeeec",
];
// VS Code's integrated terminal defaults, which differ between light and dark editor themes.
const VSCODE_DARK: Ansi16 = [
  "#000000", "#cd3131", "#0dbc79", "#e5e510", "#2472c8", "#bc3fbc", "#11a8cd", "#e5e5e5",
  "#666666", "#f14c4c", "#23d18b", "#f5f543", "#3b8eea", "#d670d6", "#29b8db", "#e5e5e5",
];
const VSCODE_LIGHT: Ansi16 = [
  "#000000", "#cd3131", "#00bc00", "#949800", "#0451a5", "#bc05bc", "#0598bc", "#555555",
  "#666666", "#cd3131", "#14ce14", "#b5ba00", "#0451a5", "#bc05bc", "#0598bc", "#a5a5a5",
];

const TANGO_PALETTE: Palette = { name: "tango", light: TANGO, dark: TANGO };

export const PALETTES: Palette[] = [
  { name: "xterm", light: XTERM, dark: XTERM },
  TANGO_PALETTE,
  { name: "vscode", light: VSCODE_LIGHT, dark: VSCODE_DARK },
];

/** The palette catalog verdicts use, chosen from the palette report (see design.md). */
export const REFERENCE_PALETTE: Palette = TANGO_PALETTE;

type Rgb = [number, number, number];

function hexToRgb(hex: string): Rgb {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const CUBE_LEVELS = [0, 95, 135, 175, 215, 255];

/**
 * Resolves a 256-color index to RGB: 0–15 from the palette, then the 6×6×6 cube, then the grayscale ramp.
 */
export function indexToRgb(index: number, ansi: Ansi16): Rgb {
  if (index < 16) {
    return hexToRgb(ansi[index] ?? "#000000");
  }
  if (index < 232) {
    const i = index - 16;
    const level = (n: number): number => CUBE_LEVELS[n] ?? 0;
    return [level(Math.floor(i / 36)), level(Math.floor(i / 6) % 6), level(i % 6)];
  }
  const v = 8 + 10 * (index - 232);
  return [v, v, v];
}

/**
 * Resolves a pair member to RGB; `default` becomes the terminal's own text or background color for the mode.
 */
function resolve(color: Color, role: "fg" | "bg", mode: Mode, palette: Palette): Rgb {
  if (color !== "default") {
    return indexToRgb(color, palette[mode]);
  }
  const darkText = (role === "fg") === (mode === "light");
  return darkText ? [0, 0, 0] : [255, 255, 255];
}

/**
 * WCAG 2 relative luminance: sRGB channels linearized, then weighted by perceived brightness.
 */
function luminance([r, g, b]: Rgb): number {
  const lin = (c: number): number => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/**
 * WCAG 2 contrast ratio between two colors, from 1 (same) to 21 (black on white).
 */
export function contrast(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return ((hi ?? 0) + 0.05) / ((lo ?? 0) + 0.05);
}

/**
 * Contrast of a recorded pair on a terminal in the given mode.
 */
export function pairContrast(pair: ColorPair, mode: Mode, palette: Palette): number {
  return contrast(resolve(pair.fg, "fg", mode, palette), resolve(pair.bg, "bg", mode, palette));
}

/**
 * Light/dark friendliness: true when every pair meets the threshold in that mode (vacuously true for no pairs).
 */
export function verdicts(pairs: ColorPair[], palette: Palette = REFERENCE_PALETTE): { light: boolean; dark: boolean } {
  const ok = (mode: Mode): boolean => pairs.every((p) => pairContrast(p, mode, palette) >= THRESHOLD);
  return { light: ok("light"), dark: ok("dark") };
}
