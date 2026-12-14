import assert from "node:assert/strict";
import { test } from "node:test";
import { PALETTES } from "./legibility.ts";
import { formatReport, paletteReport } from "./palette-report.ts";
import { validRecord } from "./test-helpers.ts";

test("one row per palette with counts from the records", () => {
  const records = [
    validRecord("plain", "x"),
    validRecord("yellow", "x", {}, [{ fg: 3, bg: "default" }]),
  ];
  const rows = paletteReport(records, PALETTES);

  assert.deepEqual(rows.map((r) => r.palette), PALETTES.map((p) => p.name));
  assert.deepEqual(rows[0], { palette: "xterm", total: 2, light: 1, dark: 2, both: 1 });
  assert.equal(formatReport(rows).split("\n").length, PALETTES.length + 1);
});
