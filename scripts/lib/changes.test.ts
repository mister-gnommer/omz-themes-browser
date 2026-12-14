import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { detectChanges } from "./changes.ts";
import { writeFacts } from "./facts.ts";
import { startRepin } from "./repin.ts";
import { sha256 } from "./source.ts";
import { pinnedSource, tempDir, validRecord, writeTree } from "./test-helpers.ts";

const BRIEF = sha256("brief");
const GIT_LIB = "function git_prompt_info() {\n}\nZSH_THEME_GIT_PROMPT_DIRTY='*'\n";

test("first run lists every theme as new", () => {
  const dir = tempDir();
  const tree = writeTree(join(dir, "tree"), { themes: { a: "x", b: "y", random: "z" } });
  const source = { ...pinnedSource(tree), exclude: { random: "launcher" } };

  const changes = detectChanges(tree, source, BRIEF, join(dir, "facts"));
  assert.deepEqual(changes, { added: ["a", "b"], changed: [], removed: [], staleBrief: [], lib: [] });
});

test("lib change lists themes calling a function the new version removed", () => {
  const dir = tempDir();
  const oldTree = writeTree(join(dir, "old"), { themes: { t: "$(old_helper)" }, lib: { "x.zsh": "function old_helper() {\n}\n" } });
  const newTree = writeTree(join(dir, "new"), { themes: { t: "$(old_helper)" }, lib: {} });
  const source = startRepin(pinnedSource(oldTree), "2".repeat(40));

  const withBaseline = detectChanges(newTree, source, BRIEF, join(dir, "facts"), oldTree);
  assert.deepEqual(withBaseline.lib, [{ file: "x.zsh", themes: ["t"], baselineMissing: false }]);

  const without = detectChanges(newTree, source, BRIEF, join(dir, "facts"));
  assert.deepEqual(without.lib, [{ file: "x.zsh", themes: [], baselineMissing: true }]);
});

test("reports each category and leaves unchanged themes out", () => {
  const dir = tempDir();
  const oldTree = writeTree(join(dir, "old"), {
    themes: { same: "PROMPT=same", edited: "PROMPT=v1", gone: "PROMPT=gone", git: "$(git_prompt_info)" },
    lib: { "git.zsh": GIT_LIB, "misc.zsh": "x" },
  });
  const newTree = writeTree(join(dir, "new"), {
    themes: { same: "PROMPT=same", edited: "PROMPT=v2", fresh: "PROMPT=new", git: "$(git_prompt_info)" },
    lib: { "git.zsh": GIT_LIB + "# reworked\n", "misc.zsh": "x" },
  });
  const facts = join(dir, "facts");
  mkdirSync(facts);
  writeFacts(validRecord("same", "PROMPT=same"), facts);
  writeFacts(validRecord("edited", "PROMPT=v1"), facts);
  writeFacts(validRecord("gone", "PROMPT=gone"), facts);
  writeFacts({ ...validRecord("git", "$(git_prompt_info)"), briefSha256: sha256("old brief") }, facts);
  const source = startRepin(pinnedSource(oldTree), "2".repeat(40));

  assert.deepEqual(detectChanges(newTree, source, BRIEF, facts, oldTree), {
    added: ["fresh"],
    changed: ["edited"],
    removed: ["gone"],
    staleBrief: ["git"],
    lib: [{ file: "git.zsh", themes: ["git"], baselineMissing: false }],
  });
});
