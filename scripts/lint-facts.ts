import { readFileSync } from "node:fs";
import { listFacts, readFacts } from "./lib/facts.ts";
import { lintRecord } from "./lib/lint.ts";
import { treeDir } from "./lib/paths.ts";
import { activeCommit, readSource, themePath } from "./lib/source.ts";

const source = readSource();
const tree = treeDir(activeCommit(source));
const only = process.argv.slice(2);
const themes = only.length > 0 ? only : listFacts().filter((t) => !(t in source.exclude));

let count = 0;
for (const theme of themes) {
  for (const issue of lintRecord(readFacts(theme), readFileSync(themePath(tree, theme), "utf8"))) {
    console.error(`${issue.theme}: [${issue.rule}] ${issue.message}`);
    count++;
  }
}
if (count > 0) {
  console.error(`\n${count} contradiction(s). Fix the record, or add a lintWaivers entry {rule, detail, reason}.`);
  process.exit(1);
}
console.log(`lint clean (${themes.length} record(s))`);
