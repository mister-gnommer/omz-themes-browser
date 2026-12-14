import assert from "node:assert/strict";
import { test } from "node:test";
import { needsNerdFont } from "./nerd-font.ts";

test("private-use glyphs count in every spelling, comments included", () => {
  assert.equal(needsNerdFont("SEGMENT_SEPARATOR=''"), true);
  assert.equal(needsNerdFont("SEGMENT_SEPARATOR=$'\\ue0b0'"), true);
  assert.equal(needsNerdFont("ICON=$'\\U000f0000'"), true);
  assert.equal(needsNerdFont("# needs a patched font: \nPROMPT='%~'"), true);
});

test("ordinary unicode symbols and emoji do not count", () => {
  assert.equal(needsNerdFont("PROMPT='➜ ✔ ✗ 🐍 %~'"), false);
  assert.equal(needsNerdFont("PROMPT=$'\\u279c '"), false);
});
