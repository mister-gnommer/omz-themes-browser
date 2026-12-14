import type { Color } from "./facts.ts";

/** zsh `colors` names; grey/gray map to black because zsh's own `colors` function does so. */
export const COLOR_NAMES: Record<string, number> = {
  black: 0, red: 1, green: 2, yellow: 3, blue: 4, magenta: 5, cyan: 6, white: 7, grey: 0, gray: 0,
};

export type ColorUse = { role: "fg" | "bg"; color: Color; literal: string };

/**
 * Normalizes a color name or number as written in `$fg[...]` or `%F{...}`.
 * @returns the color, or null when the name is undefined or a variable (not statically known)
 */
export function normalizeColor(token: string): Color | null {
  if (/^\d+$/.test(token)) {
    const n = Number(token);
    return n <= 255 ? n : null;
  }
  if (token === "default") {
    return "default";
  }
  if (!Object.hasOwn(COLOR_NAMES, token)) {
    return null;
  }
  return COLOR_NAMES[token] ?? null;
}

/**
 * Decodes the colors set by an SGR parameter list such as `0;94` or `38;5;208`.
 */
export function sgrColors(params: string, literal: string): ColorUse[] {
  const codes = params.split(";").map(Number);
  const uses: ColorUse[] = [];
  for (let i = 0; i < codes.length; i++) {
    const code = codes[i] ?? 0;
    const isExtendedPrefix = code === 38 || code === 48;
    const is256 = codes[i + 1] === 5 && codes[i + 2] !== undefined;
    const isTrueColor = codes[i + 1] === 2;
    if (isExtendedPrefix && isTrueColor) {
      // 24-bit `38;2;r;g;b` has no index; skip it so r/g/b are not read as color codes.
      i += 4;
    } else if (isExtendedPrefix && is256) {
      uses.push({ role: code === 38 ? "fg" : "bg", color: codes[i + 2] ?? 0, literal });
      i += 2;
    } else if (code >= 30 && code <= 37) {
      uses.push({ role: "fg", color: code - 30, literal });
    } else if (code >= 90 && code <= 97) {
      uses.push({ role: "fg", color: code - 90 + 8, literal });
    } else if (code >= 40 && code <= 47) {
      uses.push({ role: "bg", color: code - 40, literal });
    } else if (code >= 100 && code <= 107) {
      uses.push({ role: "bg", color: code - 100 + 8, literal });
    }
  }
  return uses;
}

const ESC = String.raw`(?:\\e|\\033|\\x1b|\\E|\x1b)`;
const PATTERNS: { re: RegExp; role: (m: RegExpMatchArray) => "fg" | "bg"; token: (m: RegExpMatchArray) => string }[] = [
  // $fg[red], ${fg_bold[red]}, $bg[blue]
  { re: /\$\{?(fg|bg)(?:_bold|_no_bold)?\[([a-z]+)\]/g, role: (m) => (m[1] === "bg" ? "bg" : "fg"), token: (m) => m[2] ?? "" },
  // %F{yellow}, %F{001}, %K{4}
  { re: /%([FK])\{([a-z]+|\d+)\}/g, role: (m) => (m[1] === "K" ? "bg" : "fg"), token: (m) => m[2] ?? "" },
  // %F1 short form (single digit)
  { re: /%([FK])(\d)(?!\d)/g, role: (m) => (m[1] === "K" ? "bg" : "fg"), token: (m) => m[2] ?? "" },
  // $FG[208], ${BG[237]} from lib/spectrum.zsh
  { re: /\$\{?(FG|BG)\[(\d{1,3})\]/g, role: (m) => (m[1] === "BG" ? "bg" : "fg"), token: (m) => m[2] ?? "" },
];

/**
 * Finds every statically known color literal in theme source. Variable-driven and undefined
 * colors are skipped because they cannot be resolved without running the theme.
 */
export function findColorLiterals(source: string): ColorUse[] {
  const uses: ColorUse[] = [];
  for (const { re, role, token } of PATTERNS) {
    for (const m of source.matchAll(re)) {
      const color = normalizeColor(token(m));
      if (color !== null) {
        uses.push({ role: role(m), color, literal: m[0] });
      }
    }
  }
  for (const m of source.matchAll(new RegExp(`${ESC}\\[([\\d;]+)m`, "g"))) {
    uses.push(...sgrColors(m[1] ?? "", m[0]));
  }
  return uses;
}
