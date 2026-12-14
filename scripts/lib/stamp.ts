import { needsNerdFont } from "./nerd-font.ts";
import { sha256 } from "./source.ts";

const KNOWN_KEYS = new Set(["theme", "themeSha256", "briefSha256", "nerd-font", "tags", "colors", "lintWaivers"]);

/**
 * Top-level keys of an agent-written record that are not part of the facts format.
 */
export function unknownKeys(record: Record<string, unknown>): string[] {
  return Object.keys(record).filter((key) => !KNOWN_KEYS.has(key));
}

/**
 * Fills the script-owned fields of an agent-written record (hashes and nerd-font) and orders
 * keys consistently. Judged fields are copied as they are. Unknown keys are kept at the end
 * rather than dropped, so validation can report them instead of losing them silently.
 * @param record parsed facts file, possibly missing the stamped fields
 * @param themeSource contents of the theme file the record describes
 * @param briefHash sha256 of the tagging brief the record was produced with
 */
export function stampRecord(record: Record<string, unknown>, themeSource: string, briefHash: string): Record<string, unknown> {
  const extras = Object.fromEntries(unknownKeys(record).map((key) => [key, record[key]]));
  const waivers = record.lintWaivers === undefined ? {} : { lintWaivers: record.lintWaivers };
  return {
    theme: record.theme,
    themeSha256: sha256(themeSource),
    briefSha256: briefHash,
    "nerd-font": needsNerdFont(themeSource),
    tags: record.tags,
    colors: record.colors,
    ...waivers,
    ...extras,
  };
}
