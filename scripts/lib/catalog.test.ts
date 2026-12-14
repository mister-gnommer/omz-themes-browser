import assert from "node:assert/strict";
import { test } from "node:test";
import { buildCatalog, copyrightLine, type CatalogInput } from "./catalog.ts";
import { REFERENCE_PALETTE } from "./legibility.ts";
import { validRecord } from "./test-helpers.ts";

function input(records = [validRecord("zeta", "x", { user: true }), validRecord("alpha", "y")]): CatalogInput {
  return {
    repo: "https://github.com/ohmyzsh/ohmyzsh",
    commit: "c".repeat(40),
    copyright: "Copyright (c) 2009-2026 Robby Russell and contributors",
    palette: REFERENCE_PALETTE,
    records,
  };
}

test("rebuild is byte-identical regardless of record order", () => {
  const first = buildCatalog(input());
  assert.equal(buildCatalog(input()), first);
  assert.equal(buildCatalog(input(input().records.reverse())), first);
});

test("entries are sorted, carry values only, and the catalog carries source and attribution", () => {
  const catalog = JSON.parse(buildCatalog(input()));

  assert.deepEqual(catalog.themes.map((t: { name: string }) => t.name), ["alpha", "zeta"]);
  assert.equal(catalog.themes[1].tags.user, true);
  assert.equal(catalog.themes[1].tags["light-friendly"], true);
  assert.equal(catalog.themes[1].source, `https://github.com/ohmyzsh/ohmyzsh/blob/${"c".repeat(40)}/themes/zeta.zsh-theme`);
  assert.ok(!JSON.stringify(catalog).includes("evidence"));
  assert.equal(catalog.attribution.license, "MIT");
  assert.equal(catalog.legibility.palette, REFERENCE_PALETTE.name);
});

test("a changed fact changes the output", () => {
  const changed = input([validRecord("zeta", "x", { user: false }), validRecord("alpha", "y")]);
  assert.notEqual(buildCatalog(changed), buildCatalog(input()));
});

test("copyright line is read from the license text", () => {
  assert.equal(copyrightLine("MIT License\n\nCopyright (c) 2009 A\n\nPermission..."), "Copyright (c) 2009 A");
  assert.throws(() => copyrightLine("no notice"));
});
