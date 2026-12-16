import { TAGS, type FactsRecord } from "./facts.ts";
import { THRESHOLD, verdicts, type Palette } from "./legibility.ts";
import { lightVariants } from "./light-variants.ts";

export type CatalogInput = {
  repo: string;
  commit: string;
  /** Copyright line from Oh My Zsh's LICENSE.txt at the pinned commit. */
  copyright: string;
  palette: Palette;
  records: FactsRecord[];
};

/**
 * Pulls the copyright line out of an MIT license text.
 */
export function copyrightLine(license: string): string {
  const line = license.split("\n").find((l) => l.startsWith("Copyright"));
  if (!line) {
    throw new Error("no Copyright line in LICENSE.txt");
  }
  return line.trim();
}

/**
 * Orders records by theme name in UTF-16 code-unit order. `localeCompare` is avoided on purpose:
 * its result depends on the ICU build, which would break byte-identical rebuilds.
 */
function byThemeName(a: FactsRecord, b: FactsRecord): number {
  if (a.theme < b.theme) {
    return -1;
  }
  if (a.theme > b.theme) {
    return 1;
  }
  return 0;
}

/**
 * Serializes the catalog the site consumes. Output depends only on the input values, with
 * entries sorted by name and keys in a fixed order, so rebuilding is byte-identical.
 * Evidence and confidence are left out: the UI needs values only.
 */
export function buildCatalog(input: CatalogInput): string {
  const themes = [...input.records]
    .sort(byThemeName)
    .map((r) => {
      const { light, dark } = verdicts(r.colors.pairs, input.palette);
      const tags: Record<string, boolean> = {};
      for (const tag of TAGS) {
        tags[tag] = r.tags[tag].value;
      }
      tags["nerd-font"] = r["nerd-font"];
      tags["light-friendly"] = light;
      tags["dark-friendly"] = dark;
      tags["light-variant"] = lightVariants.has(r.theme);
      return { name: r.theme, source: `${input.repo}/blob/${input.commit}/themes/${r.theme}.zsh-theme`, tags };
    });

  const catalog = {
    source: { repo: input.repo, commit: input.commit },
    attribution: { project: "Oh My Zsh", url: input.repo, copyright: input.copyright, license: "MIT" },
    legibility: { palette: input.palette.name, threshold: THRESHOLD },
    themes,
  };
  return JSON.stringify(catalog, null, 2) + "\n";
}

/**
 * Decides whether CI may accept the committed catalog.
 * @param pending pending repin commit from source.json; its tree was never hash-verified
 * @param committed contents of data/themes.json, or null when it does not exist
 * @param fresh catalog just built from the facts
 * @returns why the check fails, or null when the committed catalog is current
 */
export function catalogCheckError(pending: string | null, committed: string | null, fresh: string): string | null {
  if (pending !== null) {
    return "repin in progress (data/source.json has a pending commit); run `npm run repin -- --accept` before merging";
  }
  if (committed !== fresh) {
    return "data/themes.json is stale; run `npm run build` and commit it";
  }
  return null;
}
