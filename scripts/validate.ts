import { treeDir } from "./lib/paths.ts";
import { activeCommit, readSource } from "./lib/source.ts";
import { validateAll } from "./lib/validate.ts";

const source = readSource();
const errors = validateAll(treeDir(activeCommit(source)), source);
for (const error of errors) {
  console.error(error);
}
if (errors.length > 0) {
  console.error(`\n${errors.length} problem(s)`);
  process.exit(1);
}
console.log("facts valid");
