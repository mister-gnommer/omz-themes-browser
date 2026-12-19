import { FACT_KEYS } from "./facts.ts";

export type Mode = "show" | "hide" | "any";

/** One mode per known fact. */
export type Filters = Record<string, Mode>;

/**
 * Returns filters with every fact at don't care.
 */
export function emptyFilters(): Filters {
  return Object.fromEntries(FACT_KEYS.map((key) => [key, "any"]));
}

/**
 * Tells whether a theme's facts satisfy every filter (AND across facts).
 */
export function matches(tags: Record<string, boolean>, filters: Filters): boolean {
  return FACT_KEYS.every((key) => {
    const mode = filters[key];
    if (mode === "show") {
      return tags[key] === true;
    }
    if (mode === "hide") {
      return tags[key] === false;
    }
    return true;
  });
}

/**
 * Collects the known fact names listed under one query parameter, across repeats of the
 * parameter and its comma-separated values. Unknown names are dropped.
 */
function namesIn(params: URLSearchParams, param: string): Set<string> {
  const known = new Set(FACT_KEYS);
  return new Set(
    params
      .getAll(param)
      .flatMap((value) => value.split(","))
      .filter((name) => known.has(name)),
  );
}

/**
 * Reads filters from a URL query string. Unknown fact names are ignored, and a fact named
 * in both `show` and `hide` stays at don't care.
 * @param search the query string, with or without its leading `?`
 */
export function parseFilters(search: string): Filters {
  const params = new URLSearchParams(search);
  const show = namesIn(params, "show");
  const hide = namesIn(params, "hide");
  const filters = emptyFilters();
  for (const key of FACT_KEYS) {
    const shown = show.has(key);
    const hidden = hide.has(key);
    if (shown && !hidden) {
      filters[key] = "show";
    }
    if (hidden && !shown) {
      filters[key] = "hide";
    }
  }
  return filters;
}

/**
 * Writes filters into a query string, keeping unrelated parameters. Facts are listed in
 * display order and don't-care filters are left out, so equal filters give equal URLs.
 * @param search the current query string, whose other parameters are kept
 * @returns the new query string with its leading `?`, or "" when nothing is left
 */
export function serializeFilters(filters: Filters, search: string): string {
  const params = new URLSearchParams(search);
  params.delete("show");
  params.delete("hide");
  const parts = params.toString() === "" ? [] : [params.toString()];
  for (const mode of ["show", "hide"] as const) {
    const names = FACT_KEYS.filter((key) => filters[key] === mode);
    if (names.length > 0) {
      // Fact names are [a-z-] only, so the comma list needs no escaping and stays readable.
      parts.push(`${mode}=${names.join(",")}`);
    }
  }
  return parts.length === 0 ? "" : `?${parts.join("&")}`;
}

/** A selected fact can still be unanswered, so membership is independent of matching. */
export function filterPanel(search: string) {
  const modes = parseFilters(search);
  const selected = new Set(FACT_KEYS.filter(key => modes[key] !== "any"));

  return {
    modes,
    selected,
    add(key: string) {
      this.selected = new Set(this.selected).add(key);
    },
    remove(key: string) {
      const remaining = new Set(this.selected);
      remaining.delete(key);
      this.selected = remaining;
      this.modes[key] = "any";
    },
    reset() {
      this.selected = new Set<string>();
      this.modes = emptyFilters();
    },
  };
}
