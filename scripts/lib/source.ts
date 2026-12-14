import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { SOURCE_FILE } from "./paths.ts";

export type HashMap = Record<string, string>;

export type Source = {
  repo: string;
  /** Baseline commit; null until the first `repin --accept`. */
  commit: string | null;
  /** Hashes of `themes/*.zsh-theme` at the baseline commit, keyed by theme name. */
  themes: HashMap;
  /** Hashes of `lib/*.zsh` at the baseline commit, keyed by file name. */
  lib: HashMap;
  /** Theme files that are not themes, with the reason. */
  exclude: Record<string, string>;
  /** Commit being moved to; its tree is fetched unverified until accepted. */
  pending: string | null;
};

export const THEME_EXT = ".zsh-theme";

/**
 * SHA-256 hex digest of a file or buffer.
 */
export function sha256(data: string | Buffer): string {
  return createHash("sha256").update(data).digest("hex");
}

/**
 * Reads data/source.json.
 * @param file path override for tests
 */
export function readSource(file: string = SOURCE_FILE): Source {
  return JSON.parse(readFileSync(file, "utf8"));
}

/**
 * Writes data/source.json with stable formatting.
 * @param file path override for tests
 */
export function writeSource(source: Source, file: string = SOURCE_FILE): void {
  writeFileSync(file, JSON.stringify(source, null, 2) + "\n");
}

/**
 * The commit whose tree facts are produced against: the pending one while a repin is in progress, else the baseline.
 */
export function activeCommit(source: Source): string {
  const commit = source.pending ?? source.commit;
  if (commit === null) {
    throw new Error("data/source.json has no commit; run `npm run repin -- <commit>` first");
  }
  return commit;
}

/**
 * Hashes every file in `dir` whose name ends with `ext`, keyed by name without the extension
 * (for themes) or with it (for lib files), depending on `stripExt`.
 */
export function hashFiles(dir: string, ext: string, stripExt: boolean): HashMap {
  const hashes: HashMap = {};
  if (!existsSync(dir)) {
    return hashes;
  }
  for (const file of readdirSync(dir).sort()) {
    if (!file.endsWith(ext)) {
      continue;
    }
    const key = stripExt ? file.slice(0, -ext.length) : file;
    hashes[key] = sha256(readFileSync(join(dir, file)));
  }
  return hashes;
}

/**
 * Hashes of all theme files in an extracted tree, keyed by theme name.
 */
export function hashThemes(tree: string): HashMap {
  return hashFiles(join(tree, "themes"), THEME_EXT, true);
}

/**
 * Hashes of all top-level `lib/*.zsh` files in an extracted tree, keyed by file name.
 */
export function hashLib(tree: string): HashMap {
  return hashFiles(join(tree, "lib"), ".zsh", false);
}

/**
 * Names of the themes in the theme set: every theme file in the tree minus exclusions, sorted.
 */
export function themeSet(tree: string, source: Source): string[] {
  return Object.keys(hashThemes(tree)).filter((name) => !(name in source.exclude));
}

/**
 * Path of a theme file inside an extracted tree.
 */
export function themePath(tree: string, theme: string): string {
  return join(tree, "themes", theme + THEME_EXT);
}

/**
 * Compares two hash maps and lists the keys whose hashes differ, including keys missing on either side.
 */
export function diffHashes(expected: HashMap, actual: HashMap): string[] {
  const keys = new Set([...Object.keys(expected), ...Object.keys(actual)]);
  return [...keys].filter((key) => expected[key] !== actual[key]).sort();
}
