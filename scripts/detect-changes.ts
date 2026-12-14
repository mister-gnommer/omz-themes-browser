import { existsSync, readFileSync } from "node:fs";
import { detectChanges } from "./lib/changes.ts";
import { githubTarball, installTree } from "./lib/fetch.ts";
import { BRIEF_FILE, treeDir } from "./lib/paths.ts";
import { activeCommit, baselineHashes, readSource, sha256, type Source } from "./lib/source.ts";

/**
 * The accepted commit's tree, fetched and verified if needed, so removed library functions can be
 * traced to the themes that call them. Null outside a repin or when it cannot be fetched.
 */
async function baselineTree(source: Source): Promise<string | null> {
  const expected = baselineHashes(source);
  if (source.pending === null || source.commit === null || expected === null) {
    return null;
  }
  try {
    return await installTree(source.commit, githubTarball(source.repo, source.commit), expected);
  } catch (err) {
    console.warn(`baseline tree unavailable (${err instanceof Error ? err.message : err})`);
    return null;
  }
}

const source = readSource();
const briefHash = existsSync(BRIEF_FILE) ? sha256(readFileSync(BRIEF_FILE)) : "";
const changes = detectChanges(treeDir(activeCommit(source)), source, briefHash, undefined, await baselineTree(source));

const sections: [string, string[]][] = [
  ["new (tag these)", changes.added],
  ["changed upstream (re-tag)", changes.changed],
  ["removed upstream (delete facts)", changes.removed],
  ["tagged with an older brief (re-tag)", changes.staleBrief],
];
for (const [title, themes] of sections) {
  if (themes.length > 0) {
    console.log(`${title}: ${themes.length}\n  ${themes.join(" ")}`);
  }
}
for (const { file, themes, baselineMissing } of changes.lib) {
  const caveat = baselineMissing ? " (baseline tree missing: themes using removed names are not listed)" : "";
  console.log(`lib/${file} changed; themes referencing it (review)${caveat}: ${themes.length}\n  ${themes.join(" ")}`);
}
const total = sections.reduce((n, [, t]) => n + t.length, 0) + changes.lib.length;
if (total === 0) {
  console.log("no changes");
}
