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
  /** Hash of LICENSE.txt at the baseline commit; it supplies the catalog's copyright line. */
  license: string | null;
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

function isStringMap(x: unknown): x is Record<string, string> {
  if (typeof x !== "object" || x === null || Array.isArray(x)) {
    return false;
  }
  return Object.values(x).every((v) => typeof v === "string");
}

function isNullableString(x: unknown): x is string | null {
  return x === null || typeof x === "string";
}

/**
 * Checks the shape of a parsed source record.
 * @returns problems found, empty when the shape is valid
 */
export function sourceShapeErrors(raw: unknown): string[] {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return ["must be an object"];
  }
  const record: Record<string, unknown> = { ...raw };
  const errors: string[] = [];
  if (typeof record.repo !== "string") {
    errors.push("repo must be a string");
  }
  for (const key of ["commit", "pending", "license"]) {
    if (!isNullableString(record[key])) {
      errors.push(`${key} must be a string or null`);
    }
  }
  for (const key of ["themes", "lib", "exclude"]) {
    if (!isStringMap(record[key])) {
      errors.push(`${key} must map names to strings`);
    }
  }
  return errors;
}

/**
 * Reads data/source.json, failing loudly on a malformed file rather than letting missing
 * fields turn into `undefined` downstream.
 * @param file path override for tests
 */
export function readSource(file: string = SOURCE_FILE): Source {
  const raw: unknown = JSON.parse(readFileSync(file, "utf8"));
  const errors = sourceShapeErrors(raw);
  if (errors.length > 0) {
    throw new Error(`${file}: ${errors.join("; ")}`);
  }
  // sourceShapeErrors checked every field of Source above, so the cast is safe.
  return raw as Source;
}

/**
 * Checks the exclusion list against an extracted tree: each entry needs a reason and must name
 * a theme file that exists.
 * @returns problems found, empty when valid
 */
export function exclusionErrors(source: Source, tree: string): string[] {
  const themes = hashThemes(tree);
  return Object.entries(source.exclude).flatMap(([name, reason]) => {
    const errors: string[] = [];
    if (reason.trim() === "") {
      errors.push(`exclude.${name}: reason is empty`);
    }
    if (!(name in themes)) {
      errors.push(`exclude.${name}: no such theme file in the pinned source`);
    }
    return errors;
  });
}

/**
 * Hashes the baseline expects for the accepted commit; null while no commit is accepted.
 */
export function baselineHashes(source: Source): { themes: HashMap; lib: HashMap; license: string | null } | null {
  if (source.commit === null) {
    return null;
  }
  return { themes: source.themes, lib: source.lib, license: source.license };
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
 * Hash of LICENSE.txt in an extracted tree, or null if the tree has none.
 */
export function hashLicense(tree: string): string | null {
  const file = join(tree, "LICENSE.txt");
  return existsSync(file) ? sha256(readFileSync(file)) : null;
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
