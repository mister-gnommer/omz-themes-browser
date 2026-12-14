import assert from "node:assert/strict";
import { test } from "node:test";
import { writeFacts } from "./facts.ts";
import { acceptRepin, emptySource, startRepin } from "./repin.ts";
import { hashLib } from "./source.ts";
import { tempDir, validRecord, writeTree } from "./test-helpers.ts";

const OLD = "1".repeat(40);
const NEW = "2".repeat(40);

function factsFor(theme: string, themeSource: string): string {
  const dir = tempDir();
  writeFacts(validRecord(theme, themeSource), dir);
  return dir;
}

test("baseline lib hashes stay until accept", () => {
  const facts = factsFor("a", "x");
  const oldTree = writeTree(tempDir(), { themes: { a: "x" }, lib: { "git.zsh": "old" } });
  const newTree = writeTree(tempDir(), { themes: { a: "x" }, lib: { "git.zsh": "new" } });
  const baseline = acceptRepin(startRepin(emptySource(), OLD), oldTree, facts);

  const pending = startRepin(baseline, NEW);
  assert.equal(pending.commit, OLD);
  assert.deepEqual(pending.lib, hashLib(oldTree));

  const accepted = acceptRepin(pending, newTree, facts);
  assert.equal(accepted.commit, NEW);
  assert.equal(accepted.pending, null);
  assert.deepEqual(accepted.lib, hashLib(newTree));
});

test("accept refuses while facts are stale against the pending tree", () => {
  const facts = factsFor("a", "x");
  const baseline = acceptRepin(startRepin(emptySource(), OLD), writeTree(tempDir(), { themes: { a: "x" } }), facts);
  const changedTree = writeTree(tempDir(), { themes: { a: "y" } });

  assert.throws(() => acceptRepin(startRepin(baseline, NEW), changedTree, facts), /not valid against the pending tree/);
});

test("rejects abbreviated SHAs and accept without pending", () => {
  assert.throws(() => startRepin(emptySource(), "c87fd60"), /40-char/);
  assert.throws(() => acceptRepin(emptySource(), tempDir()), /no pending/);
});
