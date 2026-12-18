import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { readCatalog } from "./catalog.ts";
import { FACT_KEYS } from "./facts.ts";

const real: unknown = JSON.parse(readFileSync(new URL("../../data/themes.json", import.meta.url), "utf8"));

function tags(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return { ...Object.fromEntries(FACT_KEYS.map((k) => [k, false])), ...overrides };
}

function catalog(themes: unknown): unknown {
  return {
    source: { repo: "https://github.com/ohmyzsh/ohmyzsh", commit: "c".repeat(40) },
    attribution: { copyright: "Copyright (c) 2009 A", license: "MIT" },
    legibility: { palette: "tango", threshold: 3 },
    themes,
  };
}

test("the committed catalog passes and is sorted without regard to case", () => {
  const result = readCatalog(real);
  assert.ok(typeof result !== "string", String(result));
  const names = result.themes.map((t) => t.name);
  assert.ok(names.indexOf("agnoster") < names.indexOf("Soliah"));
  assert.equal(result.palette, "tango");
});

test("an entry missing a fact or with a non-boolean value is rejected", () => {
  const { "time": _, ...withoutTime } = tags();
  assert.match(String(readCatalog(catalog([{ name: "a", source: "s", tags: withoutTime }]))), /a: .*"time"/);
  assert.match(String(readCatalog(catalog([{ name: "a", source: "s", tags: tags({ user: "yes" }) }]))), /"user"/);
});

test("a catalog without a theme list is rejected", () => {
  assert.match(String(readCatalog(catalog(undefined))), /no theme list/);
  assert.match(String(readCatalog(null)), /missing/);
});

test("facts the page doesn't know are dropped", () => {
  const result = readCatalog(catalog([{ name: "a", source: "s", tags: tags({ sparkles: true }) }]));
  assert.ok(typeof result !== "string", String(result));
  assert.equal(Object.hasOwn(result.themes[0]?.tags ?? {}, "sparkles"), false);
});

test("all sixteen facts must be boolean", () => {
  for (const key of FACT_KEYS) {
    const invalid = tags({ [key]: 1 });
    assert.equal(typeof readCatalog(catalog([{ name: "a", source: "s", tags: invalid }])), "string");
  }
});
