import { join } from "node:path";

export const ROOT = join(import.meta.dirname, "..", "..");
export const DATA_DIR = join(ROOT, "data");
export const FACTS_DIR = join(DATA_DIR, "facts");
export const SOURCE_FILE = join(DATA_DIR, "source.json");
export const CATALOG_FILE = join(DATA_DIR, "themes.json");
export const BRIEF_FILE = join(ROOT, "tagging", "BRIEF.md");
export const CACHE_DIR = join(ROOT, ".cache", "omz");

/**
 * Directory holding the extracted Oh My Zsh tree for a commit.
 * @param commit full commit SHA
 */
export function treeDir(commit: string, cacheDir: string = CACHE_DIR): string {
  return join(cacheDir, commit);
}
export const SITE_DIR = join(ROOT, "site");
export const DIST_DIR = join(ROOT, "dist");
