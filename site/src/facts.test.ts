import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { FACT_KEYS } from "./facts.ts";

test("catalog entries contain all 16 filter facts", () => {
  const catalog: { themes: { name: string; tags: Record<string, boolean> }[] } = JSON.parse(
    readFileSync(new URL("../../data/themes.json", import.meta.url), "utf8"),
  );
  const expected = [...FACT_KEYS].sort();
  assert.equal(expected.length, 16);
  for (const theme of catalog.themes) {
    assert.deepEqual(Object.keys(theme.tags).sort(), expected, theme.name);
  }
});
