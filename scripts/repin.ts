import { existsSync } from "node:fs";
import { githubTarball, installTree } from "./lib/fetch.ts";
import { SOURCE_FILE, treeDir } from "./lib/paths.ts";
import { acceptRepin, emptySource, startRepin } from "./lib/repin.ts";
import { diffHashes, hashLib, readSource, writeSource } from "./lib/source.ts";

const arg = process.argv[2];
const source = existsSync(SOURCE_FILE) ? readSource() : emptySource();

try {
  if (arg === "--accept") {
    if (source.pending === null) {
      throw new Error("nothing to accept: no pending commit");
    }
    const tree = treeDir(source.pending);
    if (!existsSync(tree)) {
      throw new Error("pending tree not fetched; run `npm run fetch` first");
    }
    const libChanged = diffHashes(source.lib, hashLib(tree)).length;
    writeSource(acceptRepin(source, tree));
    console.log(`baseline is now ${source.pending} (${libChanged} lib file(s) changed since the previous baseline)`);
  } else if (arg) {
    const next = startRepin(source, arg);
    writeSource(next);
    const tree = await installTree(arg, githubTarball(next.repo, arg));
    console.log(`pending ${arg} fetched to ${tree}\nnext: npm run detect-changes`);
  } else {
    throw new Error("usage: npm run repin -- <commit> | --accept");
  }
} catch (err) {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
}
