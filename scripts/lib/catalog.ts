import { TAGS, type FactsRecord } from "./facts.ts";
import { THRESHOLD, verdicts, type Palette } from "./legibility.ts";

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
 * Serializes the catalog the site consumes. Output depends only on the input values, with
 * entries sorted by name and keys in a fixed order, so rebuilding is byte-identical.
 * Evidence and confidence are left out: the UI needs values only.
 */
export function buildCatalog(input: CatalogInput): string {
  const themes = [...input.records]
    .sort((a, b) => (a.theme < b.theme ? -1 : a.theme > b.theme ? 1 : 0))
    .map((r) => {
      const { light, dark } = verdicts(r.colors.pairs, input.palette);
      const tags: Record<string, boolean> = {};
      for (const tag of TAGS) {
        tags[tag] = r.tags[tag].value;
      }
      tags["nerd-font"] = r["nerd-font"];
      tags["light-friendly"] = light;
      tags["dark-friendly"] = dark;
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
