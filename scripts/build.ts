import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { buildCatalog, catalogCheckError, copyrightLine } from "./lib/catalog.ts";
import { readFacts } from "./lib/facts.ts";
import { REFERENCE_PALETTE } from "./lib/legibility.ts";
import { checkVariants } from "./lib/light-variants.ts";
import { CATALOG_FILE, treeDir } from "./lib/paths.ts";
import { activeCommit, readSource, themeSet } from "./lib/source.ts";
import { validateAll } from "./lib/validate.ts";

const check = process.argv.includes("--check");
const source = readSource();
const commit = activeCommit(source);
const tree = treeDir(commit);

const errors = validateAll(tree, source);
if (errors.length > 0) {
  console.error(`${errors.join("\n")}\n\nfacts invalid (${errors.length}); fix them before building`);
  process.exit(1);
}

const themes = themeSet(tree, source);
checkVariants(themes);
const catalog = buildCatalog({
  repo: source.repo,
  commit,
  copyright: copyrightLine(readFileSync(join(tree, "LICENSE.txt"), "utf8")),
  palette: REFERENCE_PALETTE,
  records: themes.map((theme) => readFacts(theme)),
});

if (check) {
  const committed = existsSync(CATALOG_FILE) ? readFileSync(CATALOG_FILE, "utf8") : null;
  const problem = catalogCheckError(source.pending, committed, catalog);
  if (problem !== null) {
    console.error(problem);
    process.exit(1);
  }
  console.log("data/themes.json is up to date");
} else {
  writeFileSync(CATALOG_FILE, catalog);
  console.log(`wrote ${CATALOG_FILE}`);
}
