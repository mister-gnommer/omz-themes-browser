import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { detectChanges } from "./changes.ts";
import { writeFacts } from "./facts.ts";
import { acceptRepin, emptySource, startRepin } from "./repin.ts";
import { sha256 } from "./source.ts";
import { tempDir, validRecord, writeTree } from "./test-helpers.ts";

const BRIEF = sha256("brief");
const GIT_LIB = "function git_prompt_info() {\n}\nZSH_THEME_GIT_PROMPT_DIRTY='*'\n";

test("first run lists every theme as new", () => {
  const dir = tempDir();
  const tree = writeTree(join(dir, "tree"), { themes: { a: "x", b: "y", random: "z" } });
  const source = { ...acceptRepin(startRepin(emptySource(), "1".repeat(40)), tree), exclude: { random: "launcher" } };

  const changes = detectChanges(tree, source, BRIEF, join(dir, "facts"));
  assert.deepEqual(changes, { added: ["a", "b"], changed: [], removed: [], staleBrief: [], lib: [] });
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
  const source = startRepin(acceptRepin(startRepin(emptySource(), "1".repeat(40)), oldTree), "2".repeat(40));

  assert.deepEqual(detectChanges(newTree, source, BRIEF, facts), {
    added: ["fresh"],
    changed: ["edited"],
    removed: ["gone"],
    staleBrief: ["git"],
    lib: [{ file: "git.zsh", themes: ["git"] }],
  });
});
