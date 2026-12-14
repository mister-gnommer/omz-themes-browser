import { existsSync, readFileSync } from "node:fs";
import { detectChanges } from "./lib/changes.ts";
import { BRIEF_FILE, treeDir } from "./lib/paths.ts";
import { activeCommit, readSource, sha256 } from "./lib/source.ts";

const source = readSource();
const briefHash = existsSync(BRIEF_FILE) ? sha256(readFileSync(BRIEF_FILE)) : "";
const changes = detectChanges(treeDir(activeCommit(source)), source, briefHash);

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
for (const { file, themes } of changes.lib) {
  console.log(`lib/${file} changed; themes referencing it (review): ${themes.length}\n  ${themes.join(" ")}`);
}
const total = sections.reduce((n, [, t]) => n + t.length, 0) + changes.lib.length;
if (total === 0) {
  console.log("no changes");
}
