import type { FactsRecord } from "./facts.ts";
import { needsNerdFont } from "./nerd-font.ts";
import { sha256 } from "./source.ts";

/**
 * Fills the script-owned fields of an agent-written record (hashes and nerd-font) and
 * orders keys consistently. Judged fields are copied as they are.
 * @param record parsed facts file, possibly missing the stamped fields
 * @param themeSource contents of the theme file the record describes
 * @param briefHash sha256 of the tagging brief the record was produced with
 */
export function stampRecord(record: Partial<FactsRecord>, themeSource: string, briefHash: string): Partial<FactsRecord> {
  const { theme, tags, colors, lintWaivers } = record;
  return {
    theme,
    themeSha256: sha256(themeSource),
    briefSha256: briefHash,
    "nerd-font": needsNerdFont(themeSource),
    tags,
    colors,
    ...(lintWaivers ? { lintWaivers } : {}),
  };
}
