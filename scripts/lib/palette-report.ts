import type { FactsRecord } from "./facts.ts";
import { verdicts, type Palette } from "./legibility.ts";

export type PaletteRow = { palette: string; total: number; light: number; dark: number; both: number };

/**
 * Counts how many records would be light-, dark- and both-friendly under each palette.
 */
export function paletteReport(records: FactsRecord[], palettes: Palette[]): PaletteRow[] {
  return palettes.map((palette) => {
    const results = records.map((r) => verdicts(r.colors.pairs, palette));
    return {
      palette: palette.name,
      total: records.length,
      light: results.filter((v) => v.light).length,
      dark: results.filter((v) => v.dark).length,
      both: results.filter((v) => v.light && v.dark).length,
    };
  });
}

/**
 * Renders report rows as an aligned plain-text table.
 */
export function formatReport(rows: PaletteRow[]): string {
  const header = "palette   light  dark  both  (of N)";
  const lines = rows.map(
    (r) => `${r.palette.padEnd(9)} ${String(r.light).padStart(5)} ${String(r.dark).padStart(5)} ${String(r.both).padStart(5)}  (of ${r.total})`,
  );
  return [header, ...lines].join("\n");
}
