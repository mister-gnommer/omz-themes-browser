// Stamps hashes and nerd-font into freshly tagged records. Takes explicit theme names only:
// stamping a record that was not re-tagged would hide that it is stale.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { factsPath } from "./lib/facts.ts";
import { BRIEF_FILE, treeDir } from "./lib/paths.ts";
import { activeCommit, readSource, sha256, themePath } from "./lib/source.ts";
import { stampRecord, unknownKeys } from "./lib/stamp.ts";

const themes = process.argv.slice(2);
if (themes.length === 0) {
  console.error("usage: npm run stamp -- <theme>...");
  process.exit(1);
}

const tree = treeDir(activeCommit(readSource()));
const briefHash = sha256(readFileSync(BRIEF_FILE));

/**
 * Reads a facts file as a plain object.
 * @returns the parsed record, or an error message when it is not a JSON object
 */
function readRecord(file: string): Record<string, unknown> | string {
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(file, "utf8"));
  } catch (err) {
    return `invalid JSON (${err instanceof Error ? err.message : err})`;
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return "not a JSON object";
  }
  return { ...parsed };
}

let stamped = 0;
for (const theme of themes) {
  const file = factsPath(theme);
  const source = themePath(tree, theme);
  if (!existsSync(file)) {
    console.error(`${theme}: no facts file`);
    process.exitCode = 1;
    continue;
  }
  if (!existsSync(source)) {
    console.error(`${theme}: no theme file in the pinned source`);
    process.exitCode = 1;
    continue;
  }
  const record = readRecord(file);
  if (typeof record === "string") {
    console.error(`${theme}: ${record}`);
    process.exitCode = 1;
    continue;
  }
  const extras = unknownKeys(record);
  if (extras.length > 0) {
    console.warn(`${theme}: unknown field(s) kept for validate to report: ${extras.join(", ")}`);
  }
  writeFileSync(file, JSON.stringify(stampRecord(record, readFileSync(source, "utf8"), briefHash), null, 2) + "\n");
  stamped++;
}
console.log(`stamped ${stamped} of ${themes.length} record(s)`);
