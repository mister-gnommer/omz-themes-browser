import assert from "node:assert/strict";
import { test } from "node:test";
import { acceptRepin, emptySource, startRepin } from "./repin.ts";
import { hashLib } from "./source.ts";
import { tempDir, writeTree } from "./test-helpers.ts";

const OLD = "1".repeat(40);
const NEW = "2".repeat(40);

test("baseline lib hashes stay until accept", () => {
  const oldTree = writeTree(tempDir(), { themes: { a: "x" }, lib: { "git.zsh": "old" } });
  const newTree = writeTree(tempDir(), { themes: { a: "x" }, lib: { "git.zsh": "new" } });
  const baseline = acceptRepin(startRepin(emptySource(), OLD), oldTree);

  const pending = startRepin(baseline, NEW);
  assert.equal(pending.commit, OLD);
  assert.deepEqual(pending.lib, hashLib(oldTree));

  const accepted = acceptRepin(pending, newTree);
  assert.equal(accepted.commit, NEW);
  assert.equal(accepted.pending, null);
  assert.deepEqual(accepted.lib, hashLib(newTree));
});

test("rejects abbreviated SHAs and accept without pending", () => {
  assert.throws(() => startRepin(emptySource(), "c87fd60"), /40-char/);
  assert.throws(() => acceptRepin(emptySource(), tempDir()), /no pending/);
});
