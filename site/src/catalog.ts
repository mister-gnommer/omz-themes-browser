import { FACT_KEYS } from "./facts.ts";

export type Theme = {
  name: string;
  /** Source file URL at the pinned commit. */
  source: string;
  /** Values of the facts the page filters on; other catalog facts are dropped. */
  tags: Record<string, boolean>;
};

export type Catalog = {
  repo: string;
  commit: string;
  copyright: string;
  license: string;
  palette: string;
  threshold: number;
  /** Sorted by name without regard to case. */
  themes: Theme[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function stringAt(record: Record<string, unknown>, key: string): string | null {
  const value = record[key];
  return typeof value === "string" ? value : null;
}

/**
 * Orders themes by name ignoring case; names equal except for case fall back to code-unit order.
 */
function byName(a: Theme, b: Theme): number {
  const left = a.name.toLowerCase();
  const right = b.name.toLowerCase();
  if (left !== right) {
    return left < right ? -1 : 1;
  }
  if (a.name === b.name) {
    return 0;
  }
  return a.name < b.name ? -1 : 1;
}

/**
 * Checks one catalog entry and keeps only the facts the page filters on.
 * @returns the theme, or why the entry is unusable
 */
function readTheme(raw: unknown, index: number): Theme | string {
  if (!isRecord(raw)) {
    return `theme #${index} is not an object`;
  }
  const name = stringAt(raw, "name");
  const source = stringAt(raw, "source");
  if (name === null || source === null) {
    return `theme #${index} has no name or source`;
  }
  if (!isRecord(raw.tags)) {
    return `${name}: no tags`;
  }
  const tags: Record<string, boolean> = {};
  for (const key of FACT_KEYS) {
    const value = raw.tags[key];
    if (typeof value !== "boolean") {
      return `${name}: no true/false value for "${key}"`;
    }
    tags[key] = value;
  }
  return { name, source, tags };
}

/**
 * Turns parsed catalog JSON into the page's catalog, with themes sorted by name without
 * regard to case.
 * @returns the catalog, or a message saying why it can't be used
 */
export function readCatalog(raw: unknown): Catalog | string {
  if (!isRecord(raw) || !isRecord(raw.source) || !isRecord(raw.attribution) || !isRecord(raw.legibility)) {
    return "catalog is missing its source, attribution or legibility section";
  }
  const repo = stringAt(raw.source, "repo");
  const commit = stringAt(raw.source, "commit");
  const copyright = stringAt(raw.attribution, "copyright");
  const license = stringAt(raw.attribution, "license");
  const palette = stringAt(raw.legibility, "palette");
  const threshold = raw.legibility.threshold;
  if (repo === null || commit === null || copyright === null || license === null || palette === null) {
    return "catalog header has missing fields";
  }
  if (typeof threshold !== "number") {
    return "catalog has no contrast threshold";
  }
  if (!Array.isArray(raw.themes)) {
    return "catalog has no theme list";
  }
  const themes: Theme[] = [];
  for (const [index, entry] of raw.themes.entries()) {
    const theme = readTheme(entry, index);
    if (typeof theme === "string") {
      return theme;
    }
    themes.push(theme);
  }
  return { repo, commit, copyright, license, palette, threshold, themes: themes.sort(byName) };
}
