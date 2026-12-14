import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { writeFacts, type FactsRecord } from "./facts.ts";
import { emptySource } from "./repin.ts";
import { sha256, sourceShapeErrors } from "./source.ts";
import { validateAll, validateRecord } from "./validate.ts";
import { tempDir, validRecord, writeTree } from "./test-helpers.ts";

const ONE = "PROMPT='%~ '";
const TWO = "PROMPT='%n '";

function setup(records: FactsRecord[]): { tree: string; facts: string } {
  const dir = tempDir();
  const tree = writeTree(join(dir, "tree"), { themes: { one: ONE, two: TWO, random: "# launcher" } });
  const facts = join(dir, "facts");
  mkdirSync(facts);
  records.forEach((r) => writeFacts(r, facts));
  return { tree, facts };
}

const source = { ...emptySource(), exclude: { random: "launcher" } };

test("complete valid set passes", () => {
  const { tree, facts } = setup([validRecord("one", ONE), validRecord("two", TWO)]);
  assert.deepEqual(validateAll(tree, source, facts), []);
});

test("missing and orphan records are named", () => {
  const { tree, facts } = setup([validRecord("one", ONE), validRecord("ghost", "x")]);
  const errors = validateAll(tree, source, facts);
  assert.ok(errors.includes("two: missing facts record"));
  assert.ok(errors.some((e) => e.startsWith("ghost: orphan")));
});

test("excluded file with a record fails", () => {
  const { tree, facts } = setup([validRecord("one", ONE), validRecord("two", TWO), validRecord("random", "# launcher")]);
  assert.deepEqual(validateAll(tree, source, facts), ["random: excluded from the theme set but has a facts record"]);
});

test("exclusions need a reason and an existing theme file", () => {
  const { tree, facts } = setup([validRecord("one", ONE), validRecord("two", TWO)]);
  const bad = { ...source, exclude: { random: " ", ghost: "gone upstream" } };
  assert.deepEqual(validateAll(tree, bad, facts), [
    "exclude.random: reason is empty",
    "exclude.ghost: no such theme file in the pinned source",
  ]);
});

test("a tree that drifted from the accepted baseline is reported", () => {
  const { tree, facts } = setup([validRecord("one", ONE), validRecord("two", TWO)]);
  const pinned = { ...source, commit: "1".repeat(40), themes: { one: sha256(ONE), two: sha256("other"), random: sha256("# launcher") } };
  assert.deepEqual(validateAll(tree, pinned, facts), ["themes/two.zsh-theme: differs from the pinned source (re-fetch)"]);
});

test("malformed source.json fails loudly", () => {
  assert.deepEqual(sourceShapeErrors({ ...source, pending: undefined, exclude: { random: 1 } }), [
    "pending must be a string or null",
    "exclude must map names to strings",
  ]);
});

test("stale theme hash and unstamped nerd-font are caught", () => {
  const stale = validRecord("one", "PROMPT='old'");
  const wrongFont = { ...validRecord("two", TWO), "nerd-font": true };
  const { tree, facts } = setup([stale, wrongFont]);
  const errors = validateAll(tree, source, facts);
  assert.ok(errors.includes("one: stale, theme file changed since it was tagged"));
  assert.ok(errors.includes("two: nerd-font does not match the source (run stamp)"));
});

test("unknown and missing tags are named", () => {
  const record = validRecord("one", ONE);
  const { "git-branch": _, ...rest } = record.tags;
  const raw = { ...record, tags: { ...rest, minimal: { value: true, confidence: "high", evidence: "x" } } };
  const errors = validateRecord(raw, "one");
  assert.ok(errors.includes('one: tags: unknown tag "minimal"'));
  assert.ok(errors.includes('one: tags: missing tag "git-branch"'));
});

test("judged facts need evidence and a valid confidence", () => {
  const record = validRecord("one", ONE);
  const raw = {
    ...record,
    tags: { ...record.tags, user: { value: true, confidence: "medium", evidence: "" } },
    colors: { ...record.colors, evidence: " " },
  };
  assert.deepEqual(validateRecord(raw, "one"), [
    'one: tags.user: confidence must be "high" or "low"',
    "one: tags.user: evidence is empty",
    "one: colors: evidence is empty",
  ]);
});

test("color values are checked and default-on-default is rejected", () => {
  const raw = validRecord("one", ONE, {}, [
    { fg: 256, bg: "default" },
    { fg: "default", bg: "default" },
    { fg: 3, bg: "default" },
  ]);
  assert.deepEqual(validateRecord(raw, "one"), [
    'one: colors.pairs[0]: fg and bg must be 0–255 or "default"',
    "one: colors.pairs[1]: default-on-default pairs must be omitted",
  ]);
});

test("unstamped agent output is reported, not crashed on", () => {
  const { themeSha256: _a, briefSha256: _b, "nerd-font": _c, ...agentOutput } = validRecord("one", ONE);
  const errors = validateRecord(agentOutput, "one");
  assert.equal(errors.length, 3);
  assert.ok(errors.every((e) => e.includes("run stamp")));
});
