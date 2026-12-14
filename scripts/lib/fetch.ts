import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { diffHashes, hashLib, hashLicense, hashThemes, type HashMap } from "./source.ts";
import { treeDir } from "./paths.ts";

export type Expected = { themes: HashMap; lib: HashMap; license: string | null };

const DOWNLOAD_TIMEOUT_MS = 60_000;

/**
 * Extracts a source tree into `dir`; injected so tests can run without the network.
 */
export type Extractor = (dir: string) => Promise<void>;

/**
 * Lists files in an extracted tree whose hash differs from the expected hashes.
 * @returns paths relative to the tree, e.g. `themes/agnoster.zsh-theme`
 */
export function verifyTree(tree: string, expected: Expected): string[] {
  const themes = diffHashes(expected.themes, hashThemes(tree)).map((name) => `themes/${name}.zsh-theme`);
  const lib = diffHashes(expected.lib, hashLib(tree)).map((name) => `lib/${name}`);
  const licenseDiffers = expected.license !== null && expected.license !== hashLicense(tree);
  const license = licenseDiffers ? ["LICENSE.txt"] : [];
  return [...themes, ...lib, ...license];
}

/**
 * Throws if an extracted tree does not match the expected hashes.
 */
function assertTree(tree: string, commit: string, expected: Expected): void {
  const mismatched = verifyTree(tree, expected);
  if (mismatched.length > 0) {
    throw new Error(`hash mismatch for commit ${commit}:\n  ${mismatched.join("\n  ")}`);
  }
}

/**
 * Makes the tree for `commit` available under the cache, extracting into a temp dir first so an
 * interrupted or failed run never leaves a partial tree behind. An already cached tree is
 * re-verified; one that no longer matches is discarded and extracted again, since the cache is
 * disposable and the hashes, not the cache, define the pinned source.
 * @param expected hashes to verify against; omit to skip verification (pending commits)
 * @returns path of the extracted tree
 */
export async function installTree(
  commit: string,
  extract: Extractor,
  expected?: Expected,
  cacheDir?: string,
): Promise<string> {
  const target = treeDir(commit, cacheDir);
  if (existsSync(target)) {
    const stale = expected !== undefined && verifyTree(target, expected).length > 0;
    if (!stale) {
      return target;
    }
    console.warn(`cached tree for ${commit} does not match the pin; extracting it again`);
    rmSync(target, { recursive: true, force: true });
  }
  const parent = join(target, "..");
  mkdirSync(parent, { recursive: true });
  const tmp = mkdtempSync(join(parent, ".tmp-"));
  try {
    await extract(tmp);
    if (expected) {
      assertTree(tmp, commit, expected);
    }
    renameSync(tmp, target);
    return target;
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

/**
 * Extractor that downloads the GitHub tarball of `repo` at `commit` and unpacks `themes/`, `lib/` and `LICENSE.txt`.
 * @param repo repository URL, e.g. https://github.com/ohmyzsh/ohmyzsh
 */
export function githubTarball(repo: string, commit: string): Extractor {
  const url = repo.replace("https://github.com/", "https://codeload.github.com/") + `/tar.gz/${commit}`;
  return async (dir) => {
    const res = await fetch(url, { signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS) });
    if (!res.ok) {
      throw new Error(`download failed: ${res.status} ${url}`);
    }
    const archive = join(dir, "source.tar.gz");
    writeFileSync(archive, Buffer.from(await res.arrayBuffer()));
    // GitHub tarballs have one top-level dir named <repo>-<commit>.
    const top = `${repo.split("/").pop()}-${commit}`;
    execFileSync("tar", ["-xzf", archive, "-C", dir, "--strip-components=1", `${top}/themes`, `${top}/lib`, `${top}/LICENSE.txt`]);
    rmSync(archive);
  };
}
