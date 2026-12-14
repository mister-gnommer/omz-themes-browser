import { githubTarball, installTree } from "./lib/fetch.ts";
import { activeCommit, baselineHashes, readSource } from "./lib/source.ts";

const source = readSource();
const commit = activeCommit(source);
// Only the accepted baseline has recorded hashes; a pending commit is fetched as-is.
const isBaseline = commit === source.commit;
const expected = isBaseline ? baselineHashes(source) : null;

try {
  const tree = await installTree(commit, githubTarball(source.repo, commit), expected ?? undefined);
  console.log(`${expected ? "verified" : "pending, unverified"}: ${tree}`);
} catch (err) {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
}
