import assert from "node:assert/strict";
import { test } from "node:test";
import { buildCatalog, catalogCheckError, copyrightLine, type CatalogInput } from "./catalog.ts";
import { REFERENCE_PALETTE } from "./legibility.ts";
import { checkVariants } from "./light-variants.ts";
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

test("check mode fails on a changed fact, a missing catalog, or a pending repin", () => {
  const committed = buildCatalog(input());
  const changed = buildCatalog(input([validRecord("zeta", "x", { user: false }), validRecord("alpha", "y")]));

  assert.equal(catalogCheckError(null, committed, buildCatalog(input())), null);
  assert.match(catalogCheckError(null, committed, changed) ?? "", /stale/);
  assert.match(catalogCheckError(null, null, committed) ?? "", /stale/);
  assert.match(catalogCheckError("d".repeat(40), committed, committed) ?? "", /repin in progress/);
});

test("copyright line is read from the license text", () => {
  assert.equal(copyrightLine("MIT License\n\nCopyright (c) 2009 A\n\nPermission..."), "Copyright (c) 2009 A");
  assert.throws(() => copyrightLine("no notice"));
});

test("light settings are independent of contrast and must reference current themes", () => {
  const names = ["agnoster", "blinks", "plain"];
  checkVariants(names);
  assert.throws(() => checkVariants(names.slice(1)), /agnoster/);
  const { themes } = JSON.parse(buildCatalog(input(names.map((name) => validRecord(name, "")))));
  assert.deepEqual(themes.map(({ tags }: { tags: Record<string, boolean> }) =>
    [tags["light-variant"], tags["light-friendly"]]), [[true, true], [true, true], [false, true]]);
});
