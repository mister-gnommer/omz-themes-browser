import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { TAGS } from "./facts.ts";
import { BRIEF_FILE } from "./paths.ts";

test("brief defines every vocabulary tag", () => {
  const brief = readFileSync(BRIEF_FILE, "utf8");
  const missing = TAGS.filter((tag) => !brief.includes(`| \`${tag}\` |`));
  assert.deepEqual(missing, []);
});
