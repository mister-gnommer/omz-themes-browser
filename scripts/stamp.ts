// Stamps hashes and nerd-font into freshly tagged records. Takes explicit theme names only:
// stamping a record that was not re-tagged would hide that it is stale.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { factsPath } from "./lib/facts.ts";
import { BRIEF_FILE, treeDir } from "./lib/paths.ts";
import { activeCommit, readSource, sha256, themePath } from "./lib/source.ts";
import { stampRecord } from "./lib/stamp.ts";

const themes = process.argv.slice(2);
if (themes.length === 0) {
  console.error("usage: npm run stamp -- <theme>...");
  process.exit(1);
}

const tree = treeDir(activeCommit(readSource()));
const briefHash = sha256(readFileSync(BRIEF_FILE));

for (const theme of themes) {
  const file = factsPath(theme);
  if (!existsSync(file)) {
    console.error(`${theme}: no facts file`);
    process.exitCode = 1;
    continue;
  }
  const record = JSON.parse(readFileSync(file, "utf8"));
  const stamped = stampRecord(record, readFileSync(themePath(tree, theme), "utf8"), briefHash);
  writeFileSync(file, JSON.stringify(stamped, null, 2) + "\n");
}
console.log(`stamped ${themes.length} record(s)`);
