import { hashLib, hashLicense, hashThemes, type Source } from "./source.ts";
import { validateAll } from "./validate.ts";

export const OMZ_REPO = "https://github.com/ohmyzsh/ohmyzsh";

/**
 * Source record for a repository that has never been pinned.
 */
export function emptySource(): Source {
  return { repo: OMZ_REPO, commit: null, themes: {}, lib: {}, license: null, exclude: {}, pending: null };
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
 * Accepting replaces the lib baseline, which erases the "lib changed" signal from
 * detect-changes, so it is refused until every facts record is valid against the new tree.
 * @param tree extracted tree of the pending commit
 * @param factsDir facts directory to validate, defaulting to the project's
 */
export function acceptRepin(source: Source, tree: string, factsDir?: string): Source {
  if (source.pending === null) {
    throw new Error("nothing to accept: no pending commit");
  }
  const errors = validateAll(tree, source, factsDir);
  if (errors.length > 0) {
    throw new Error(`facts are not valid against the pending tree; finish re-tagging first:\n  ${errors.join("\n  ")}`);
  }
  return {
    ...source,
    commit: source.pending,
    themes: hashThemes(tree),
    lib: hashLib(tree),
    license: hashLicense(tree),
    pending: null,
  };
}
