import assert from "node:assert/strict";
import { test } from "node:test";
import { contrast, indexToRgb, pairContrast, PALETTES, REFERENCE_PALETTE, verdicts } from "./legibility.ts";

const xterm = PALETTES[0]!; // test fixture: PALETTES is a non-empty literal
const ref = REFERENCE_PALETTE;

test("extended indices resolve through the cube and grayscale ramp", () => {
  assert.deepEqual(indexToRgb(208, xterm.dark), [0xff, 0x87, 0x00]);
  assert.deepEqual(indexToRgb(16, xterm.dark), [0, 0, 0]);
  assert.deepEqual(indexToRgb(232, xterm.dark), [8, 8, 8]);
  assert.deepEqual(indexToRgb(255, xterm.dark), [238, 238, 238]);
  assert.deepEqual(indexToRgb(3, xterm.dark), [0xcd, 0xcd, 0x00]);
});

test("contrast matches known WCAG values", () => {
  assert.equal(contrast([0, 0, 0], [255, 255, 255]), 21);
  assert.equal(pairContrast({ fg: 0, bg: 15 }, "light", xterm), 21);
  assert.ok(Math.abs(pairContrast({ fg: 3, bg: "default" }, "light", xterm) - 1.7) < 0.05);
});

test("spec scenarios hold for the reference palette", () => {
  assert.equal(ref.name, "tango");
  assert.ok(Math.abs(pairContrast({ fg: 3, bg: "default" }, "light", ref) - 2.5) < 0.05);
  assert.ok(Math.abs(pairContrast({ fg: 0, bg: 15 }, "light", ref) - 10.9) < 0.05);
});

test("default resolves to the terminal's own colors per mode", () => {
  // Same blue segment: black text (light mode) is ~2.2:1, white text (dark mode) ~9.4:1.
  assert.ok(pairContrast({ fg: "default", bg: 4 }, "light", xterm) < 3);
  assert.ok(pairContrast({ fg: "default", bg: 4 }, "dark", xterm) > 3);
});

test("one illegible pair fails the mode, no pairs is friendly in both", () => {
  const legible = { fg: 1, bg: "default" as const };
  assert.deepEqual(verdicts([legible, legible, { fg: 3, bg: "default" }], xterm), { light: false, dark: true });
  assert.deepEqual(verdicts([], xterm), { light: true, dark: true });
});

test("pair order does not change verdicts", () => {
  const pairs = [{ fg: 3, bg: "default" as const }, { fg: 4, bg: "default" as const }, { fg: 2, bg: 0 }];
  assert.deepEqual(verdicts(pairs, xterm), verdicts([...pairs].reverse(), xterm));
});
