import { hashLib, hashThemes, type Source } from "./source.ts";

export const OMZ_REPO = "https://github.com/ohmyzsh/ohmyzsh";

/**
 * Source record for a repository that has never been pinned.
 */
export function emptySource(): Source {
  return { repo: OMZ_REPO, commit: null, themes: {}, lib: {}, exclude: {}, pending: null };
}

/**
 * Marks `commit` as pending, leaving the baseline hashes untouched so change detection
 * can compare the new tree against them.
 */
export function startRepin(source: Source, commit: string): Source {
  if (!/^[0-9a-f]{40}$/.test(commit)) {
    throw new Error(`expected a full 40-char commit SHA, got "${commit}"`);
  }
  return { ...source, pending: commit };
}

/**
 * Promotes the pending commit to the baseline, recording the hashes of its tree.
 * @param tree extracted tree of the pending commit
 */
export function acceptRepin(source: Source, tree: string): Source {
  if (source.pending === null) {
    throw new Error("nothing to accept: no pending commit");
  }
  return { ...source, commit: source.pending, themes: hashThemes(tree), lib: hashLib(tree), pending: null };
}
