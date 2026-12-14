import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { TAGS, type ColorPair, type FactsRecord, type Tag } from "./facts.ts";
import { needsNerdFont } from "./nerd-font.ts";
import { emptySource } from "./repin.ts";
import { hashLib, hashLicense, hashThemes, sha256, type Source } from "./source.ts";

export type TreeSpec = { themes?: Record<string, string>; lib?: Record<string, string> };

/**
 * Creates a fresh temp directory for a test.
 */
export function tempDir(): string {
  return mkdtempSync(join(tmpdir(), "omz-test-"));
}

/**
 * A complete, valid facts record for `theme`, with every tag false unless overridden.
 * @param themeSource contents of the theme file, used for the stamped fields
 */
export function validRecord(
  theme: string,
  themeSource: string,
  overrides: Partial<Record<Tag, boolean>> = {},
  pairs: ColorPair[] = [],
): FactsRecord {
  const tags = Object.fromEntries(
    TAGS.map((tag) => [tag, { value: overrides[tag] ?? false, confidence: "high", evidence: "fixture" }]),
  );
  return {
    theme,
    themeSha256: sha256(themeSource),
    briefSha256: sha256("brief"),
    "nerd-font": needsNerdFont(themeSource),
    // Object.fromEntries loses the key type; TAGS supplies every Tag key, so the cast is safe.
    tags: tags as FactsRecord["tags"],
    colors: { pairs, confidence: "high", evidence: "fixture" },
  };
}

/**
 * Writes a fake Oh My Zsh tree (themes/*.zsh-theme, lib/*) into `dir`.
 * @returns `dir`
 */
export function writeTree(dir: string, spec: TreeSpec): string {
  mkdirSync(join(dir, "themes"), { recursive: true });
  mkdirSync(join(dir, "lib"), { recursive: true });
  for (const [name, body] of Object.entries(spec.themes ?? {})) {
    writeFileSync(join(dir, "themes", `${name}.zsh-theme`), body);
  }
  for (const [name, body] of Object.entries(spec.lib ?? {})) {
    writeFileSync(join(dir, "lib", name), body);
  }
  return dir;
}

/**
 * A source record pinned to `tree` as its baseline, without the facts check `acceptRepin` makes.
 */
export function pinnedSource(tree: string, commit = "1".repeat(40)): Source {
  return { ...emptySource(), commit, themes: hashThemes(tree), lib: hashLib(tree), license: hashLicense(tree) };
}
