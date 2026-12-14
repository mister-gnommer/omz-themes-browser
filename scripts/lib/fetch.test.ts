import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { installTree, type Expected } from "./fetch.ts";
import { hashLib, hashThemes } from "./source.ts";
import { tempDir, writeTree } from "./test-helpers.ts";

const COMMIT = "a".repeat(40);
const SPEC = { themes: { one: "PROMPT='%~ '" }, lib: { "git.zsh": "git_prompt_info() {}" } };

function expectedFor(spec: typeof SPEC): Expected {
  const ref = writeTree(tempDir(), spec);
  return { themes: hashThemes(ref), lib: hashLib(ref), license: null };
}

test("installs a verified tree", async () => {
  const cache = tempDir();
  const tree = await installTree(COMMIT, async (dir) => void writeTree(dir, SPEC), expectedFor(SPEC), cache);

  assert.equal(tree, join(cache, COMMIT));
  assert.deepEqual(readdirSync(join(tree, "themes")), ["one.zsh-theme"]);
});

test("hash mismatch fails, names the file and leaves no cache dir", async () => {
  const cache = tempDir();
  const tampered = { ...SPEC, themes: { one: "PROMPT='tampered'" } };

  await assert.rejects(
    installTree(COMMIT, async (dir) => void writeTree(dir, tampered), expectedFor(SPEC), cache),
    /themes\/one\.zsh-theme/,
  );
  assert.deepEqual(readdirSync(cache), []);
});

test("interrupted extraction leaves no cache dir", async () => {
  const cache = tempDir();
  const extract = async (dir: string): Promise<void> => {
    writeTree(dir, SPEC);
    throw new Error("network dropped");
  };

  await assert.rejects(installTree(COMMIT, extract, undefined, cache), /network dropped/);
  assert.equal(existsSync(join(cache, COMMIT)), false);
  assert.deepEqual(readdirSync(cache), []);
});

test("a cached tree that no longer matches the pin is replaced by a fresh extraction", async () => {
  const cache = tempDir();
  const extract = async (dir: string): Promise<void> => void writeTree(dir, SPEC);
  const tree = await installTree(COMMIT, extract, expectedFor(SPEC), cache);
  writeFileSync(join(tree, "themes", "one.zsh-theme"), "PROMPT='edited locally'");

  await installTree(COMMIT, extract, expectedFor(SPEC), cache);
  assert.equal(readFileSync(join(tree, "themes", "one.zsh-theme"), "utf8"), SPEC.themes.one);

  // If the fresh download is also wrong, the mismatch is reported.
  writeFileSync(join(tree, "themes", "one.zsh-theme"), "PROMPT='edited locally'");
  const bad = async (dir: string): Promise<void> => void writeTree(dir, { ...SPEC, themes: { one: "bad" } });
  await assert.rejects(installTree(COMMIT, bad, expectedFor(SPEC), cache), /themes\/one\.zsh-theme/);
});

test("existing tree is reused without extracting", async () => {
  const cache = tempDir();
  await installTree(COMMIT, async (dir) => void writeTree(dir, SPEC), undefined, cache);

  await installTree(COMMIT, async () => assert.fail("should not extract again"), undefined, cache);
});
