import { githubTarball, installTree } from "./lib/fetch.ts";
import { activeCommit, readSource } from "./lib/source.ts";

const source = readSource();
const commit = activeCommit(source);
// Only the accepted baseline has recorded hashes; a pending commit is fetched as-is.
const expected = commit === source.commit ? { themes: source.themes, lib: source.lib } : undefined;

try {
  const tree = await installTree(commit, githubTarball(source.repo, commit), expected);
  console.log(`${expected ? "verified" : "pending, unverified"}: ${tree}`);
} catch (err) {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
}
