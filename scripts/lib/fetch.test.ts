import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { installTree } from "./fetch.ts";
import { hashLib, hashThemes } from "./source.ts";
import { tempDir, writeTree } from "./test-helpers.ts";

const COMMIT = "a".repeat(40);
const SPEC = { themes: { one: "PROMPT='%~ '" }, lib: { "git.zsh": "git_prompt_info() {}" } };

function expectedFor(spec: typeof SPEC): { themes: Record<string, string>; lib: Record<string, string> } {
  const ref = writeTree(tempDir(), spec);
  return { themes: hashThemes(ref), lib: hashLib(ref) };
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

test("existing tree is reused without extracting", async () => {
  const cache = tempDir();
  await installTree(COMMIT, async (dir) => void writeTree(dir, SPEC), undefined, cache);

  await installTree(COMMIT, async () => assert.fail("should not extract again"), undefined, cache);
});
