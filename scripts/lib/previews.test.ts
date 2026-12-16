import assert from "node:assert/strict";
import fs, { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { rendererHash, runtimeInputs, verifiedBytes } from "./preview-runtime.ts";
import { expected, previews } from "./previews.ts";
import { emptySource } from "./repin.ts";
import { sha256 } from "./source.ts";
import { tempDir } from "./test-helpers.ts";

const source = { ...emptySource(), themes: { Soliah: "a", "wezm+": "b", blinks: "c", emotty: "d", random: "e" },
  exclude: { random: "launcher" } };
const plan = (): ReturnType<typeof expected> => expected(source, new Map());
const render = async (name: string, mode: string): Promise<Buffer> => Buffer.from(name + mode);

test("unaccepted pins and missing or modified runtime files fail before use", () => {
  assert.throws(() => runtimeInputs({ ...source, pending: "pending" }), /repin/);
  const path = join(tempDir(), "emoji.plugin.zsh");
  assert.throws(() => verifiedBytes(path, sha256("expected")), /ENOENT/);
  writeFileSync(path, "modified");
  assert.throws(() => verifiedBytes(path, sha256("expected")), /mismatch/);
});

test("changing only the terminal launch arguments invalidates the renderer", () => {
  const copy = join(tempDir(), "preview-runtime.ts");
  const original = readFileSync(new URL("./preview-runtime.ts", import.meta.url), "utf8");
  writeFileSync(copy, original);
  assert.equal(rendererHash(copy), rendererHash());
  writeFileSync(copy, original.replace("--hostname=dev", "--hostname=work"));
  assert.notEqual(rendererHash(copy), rendererHash());
});

test("invalidation follows theme, shared library and plugin inputs", () => {
  const original = plan();
  const plugin = expected(source, new Map([["plugins/emoji/a.zsh", "new"]]));
  assert.deepEqual(plugin.blinks, original.blinks);
  assert.notDeepEqual(plugin.emotty, original.emotty);
  const shared = expected(source, new Map([["lib/git.zsh", "new"]]));
  for (const name of Object.keys(original)) {
    assert.notDeepEqual(shared[name], original[name]);
  }
  const changed = expected({ ...source, themes: { ...source.themes, Soliah: "new" } }, new Map());
  assert.notDeepEqual(changed.Soliah, original.Soliah);
  assert.deepEqual(changed["wezm+"], original["wezm+"]);
});

test("selective, no-op and full refreshes preserve exact catalog names", async () => {
  const dir = tempDir();
  const calls: string[] = [];
  const run = (option: string): Promise<void> => previews(dir, plan(), option, async (name, mode) => {
    calls.push(name + "/" + mode);
    return render(name, mode);
  });
  await assert.rejects(run("soliah"), /Unknown/);
  await assert.rejects(run("random"), /Unknown/);
  await run("");
  assert.equal(calls.length, 9);
  calls.length = 0;
  await run("");
  await run("--check");
  assert.deepEqual(calls, []);
  await run("wezm+");
  assert.deepEqual(calls, ["wezm+/dark", "wezm+/light"]);
  calls.length = 0;
  await run("--all");
  assert.equal(calls.length, 9);
});

test("a failed final mode preserves the complete former set", async () => {
  const dir = tempDir();
  await previews(dir, plan(), "blinks", render);
  const before = readFileSync(join(dir, "manifest.json"));
  await assert.rejects(previews(dir, plan(), "blinks", async (_, mode) => {
    if (mode === "light-variant") {
      throw new Error("timeout");
    }
    return Buffer.from("replacement");
  }), /failed/);
  assert.deepEqual(readFileSync(join(dir, "manifest.json")), before);
  assert.equal(readFileSync(join(dir, "blinks/dark.png"), "utf8"), "blinksdark");
});

for (const failingFile of ["blinks/light.png", "manifest.json"]) {
  test(`failure replacing ${failingFile} rolls back published files and metadata`, async (t) => {
    const dir = tempDir();
    await previews(dir, plan(), "", render);
    const before = readFileSync(join(dir, "manifest.json"));
    const rename = fs.renameSync;
    t.mock.method(fs, "renameSync", (from: fs.PathLike, to: fs.PathLike) => {
      if (to === join(dir, failingFile)) {
        throw new Error("rename failed");
      }
      rename(from, to);
    });

    const reduced = plan();
    delete reduced.emotty;
    await assert.rejects(previews(dir, reduced, "--all", async () => Buffer.from("new")), /rename failed/);
    assert.deepEqual(readFileSync(join(dir, "manifest.json")), before);
    await previews(dir, plan(), "--check", render);
  });
}

test("retry after a partial refresh prunes a retired light variant", async () => {
  const dir = tempDir();
  await previews(dir, plan(), "", render);
  const variant = join(dir, "blinks/light-variant.png");
  const next = plan();
  assert.ok(next.blinks && next.emotty);
  delete next.blinks.files["light-variant.png"];
  next.blinks.setting = null;
  next.emotty.input = "changed";

  await assert.rejects(previews(dir, next, "", async (name, mode) => {
    if (name === "emotty") {
      throw new Error("timeout");
    }
    return render(name, mode);
  }), /failed/);
  assert.ok(existsSync(variant));

  await previews(dir, next, "", render);
  assert.equal(existsSync(variant), false);
  await previews(dir, next, "--check", render);
});

test("check reports damaged, missing, stale and extra assets without repairing them", async () => {
  const dir = tempDir();
  await previews(dir, plan(), "", render);
  const path = join(dir, "manifest.json");
  const metadata = JSON.parse(readFileSync(path, "utf8"));
  metadata.blinks.setting = null;
  metadata.emotty.input = "old";
  writeFileSync(path, JSON.stringify(metadata));
  rmSync(join(dir, "Soliah/dark.png"));
  writeFileSync(join(dir, "wezm+/dark.png"), "broken");
  writeFileSync(join(dir, "extra.png"), "unmanaged");
  await assert.rejects(previews(dir, plan(), "--check", render), /Soliah.*wezm\+.*blinks.*emotty.*extra.png/);
  assert.equal(existsSync(join(dir, "Soliah/dark.png")), false);
  assert.equal(readFileSync(join(dir, "wezm+/dark.png"), "utf8"), "broken");

  const reduced = plan();
  delete reduced.emotty;
  await previews(dir, reduced, "", render);
  assert.equal(existsSync(join(dir, "emotty/dark.png")), false);
  assert.equal(readFileSync(join(dir, "extra.png"), "utf8"), "unmanaged");
  rmSync(join(dir, "extra.png"));
  await previews(dir, plan(), "", render);
  await previews(dir, plan(), "--check", render);
});
