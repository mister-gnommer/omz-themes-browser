import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { listFacts, readFacts } from "./facts.ts";
import { diffHashes, hashLib, hashThemes, themePath, themeSet, type Source } from "./source.ts";

/** `baselineMissing`: names the previous version defined are unknown, so `themes` may be incomplete. */
export type LibChange = { file: string; themes: string[]; baselineMissing: boolean };

export type Changes = {
  added: string[];
  changed: string[];
  removed: string[];
  staleBrief: string[];
  lib: LibChange[];
};

/**
 * Names a zsh library file defines that themes may depend on: functions and `ZSH_THEME_*` variables.
 */
export function definedNames(libSource: string): string[] {
  const names = new Set<string>();
  for (const m of libSource.matchAll(/^\s*(?:function\s+)?([\w:-]+)\s*\(\)/gm)) {
    names.add(m[1] ?? "");
  }
  for (const m of libSource.matchAll(/^\s*function\s+([\w:-]+)/gm)) {
    names.add(m[1] ?? "");
  }
  for (const m of libSource.matchAll(/\b(ZSH_THEME_\w+)=/g)) {
    names.add(m[1] ?? "");
  }
  names.delete("");
  return [...names].sort();
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Themes whose source references any of `names` as a whole word.
 */
function themesReferencing(tree: string, themes: string[], names: string[]): string[] {
  if (names.length === 0) {
    return [];
  }
  const re = new RegExp(`(?<![\\w:-])(?:${names.map(escapeRegExp).join("|")})(?![\\w:-])`);
  return themes.filter((theme) => re.test(readFileSync(themePath(tree, theme), "utf8")));
}

/**
 * Names defined by a lib file in a tree, or an empty list when the file does not exist there.
 */
function namesIn(tree: string, file: string): string[] {
  const path = join(tree, "lib", file);
  return existsSync(path) ? definedNames(readFileSync(path, "utf8")) : [];
}

/**
 * Compares facts records and the baseline library hashes with the active tree.
 * @param tree extracted tree of the active (possibly pending) commit
 * @param briefHash sha256 of the current tagging brief
 * @param baselineTree extracted tree of the accepted commit, used to find themes that call
 *   functions a library change removed or renamed; null when it is not available
 */
export function detectChanges(
  tree: string,
  source: Source,
  briefHash: string,
  factsDir?: string,
  baselineTree: string | null = null,
): Changes {
  const themes = themeSet(tree, source);
  const inSet = new Set(themes);
  const hashes = hashThemes(tree);
  const facts = listFacts(factsDir).filter((name) => !(name in source.exclude));
  const tagged = new Set(facts);

  const removed = facts.filter((name) => !inSet.has(name));
  const kept = facts.filter((name) => inSet.has(name)).map((name) => readFacts(name, factsDir));
  const changed = kept.filter((r) => r.themeSha256 !== hashes[r.theme]).map((r) => r.theme);
  const staleBrief = kept.filter((r) => r.briefSha256 !== briefHash).map((r) => r.theme);

  const lib = diffHashes(source.lib, hashLib(tree)).map((file) => {
    const oldNames = baselineTree ? namesIn(baselineTree, file) : [];
    const names = [...new Set([...namesIn(tree, file), ...oldNames])];
    return { file, themes: themesReferencing(tree, themes, names), baselineMissing: baselineTree === null };
  });

  return { added: themes.filter((t) => !tagged.has(t)), changed, removed, staleBrief, lib };
}
