import fs, { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { lightVariants } from "./light-variants.ts";
import { rendererHash } from "./preview-runtime.ts";
import { sha256, type Source } from "./source.ts";

type Entry = { input: string; setting: string | null; files: Record<string, string> };
type Manifest = Record<string, Entry>;
type Render = (name: string, mode: string) => Promise<Buffer>;

/** Compute expected modes and invalidate only consumers of plugin changes. */
export function expected(source: Source, inputs: Map<string, string>): Manifest {
  const renderer = rendererHash();
  const result: Manifest = {};
  for (const [name, hash] of Object.entries(source.themes)) {
    if (Object.hasOwn(source.exclude, name)) {
      continue;
    }
    if (!/^[\w+-][\w.+-]*$/.test(name)) {
      throw new Error("Unsafe theme name " + name);
    }
    const setting = lightVariants.get(name) ?? null;
    const runtime = [...inputs].filter(([path]) => name === "emotty" || !path.startsWith("plugins/"));
    const input = sha256(JSON.stringify([hash, renderer, runtime, setting]));
    const files: Record<string, string> = { "dark.png": "", "light.png": "" };
    if (setting) {
      files["light-variant.png"] = "";
    }
    result[name] = { input, setting, files };
  }
  return result;
}

/** Find differences without trusting paths from the previous manifest. */
function stale(dir: string, plan: Manifest, current: Manifest): string[] {
  const problems = new Set<string>();
  for (const [name, entry] of Object.entries(plan)) {
    const old = current[name];
    if (old?.input !== entry.input || old.setting !== entry.setting || !old.files ||
        Object.keys(old.files).length !== Object.keys(entry.files).length) {
      problems.add(name);
      continue;
    }
    for (const file of Object.keys(entry.files)) {
      const path = join(dir, name, file);
      if (!existsSync(path) || sha256(readFileSync(path)) !== old.files[file]) {
        problems.add(name);
      }
    }
  }
  return [...problems];
}

/** Keep incomplete captures out of the publication batch. */
async function renderTheme(dir: string, name: string, entry: Entry, render: Render): Promise<Map<string, Buffer>> {
  const images = new Map<string, Buffer>();
  for (const file of Object.keys(entry.files)) {
    try {
      const bytes = await render(name, file.slice(0, -4));
      const target = join(dir, name, file);
      if (!existsSync(target) || !bytes.equals(readFileSync(target))) {
        images.set(join(name, file), bytes);
      }
      entry.files[file] = sha256(bytes);
    } catch (error) {
      throw new Error(`${name}/${file}: ${error}`);
    }
  }
  return images;
}

/** Stage all writes before replacing files. Keep originals until the manifest succeeds. */
function publish(dir: string, changes: Map<string, Buffer | null>): void {
  if (!changes.size) {
    return;
  }
  mkdirSync(dir, { recursive: true });
  const stage = mkdtempSync(join(dir, ".publish-"));
  const undo: Array<() => void> = [];
  let keepBackups = false;
  try {
    for (const [file, bytes] of changes) {
      if (bytes !== null) {
        const path = join(stage, "new", file);
        mkdirSync(dirname(path), { recursive: true });
        writeFileSync(path, bytes);
      }
    }
    for (const [file, bytes] of changes) {
      const target = join(dir, file);
      const backup = join(stage, "old", file);
      const replacing = existsSync(target);
      if (replacing) {
        mkdirSync(dirname(backup), { recursive: true });
        fs.linkSync(target, backup);
      } else {
        mkdirSync(dirname(target), { recursive: true });
      }
      if (bytes === null) {
        rmSync(target);
      } else {
        fs.renameSync(join(stage, "new", file), target);
      }
      if (replacing) {
        undo.push(() => fs.renameSync(backup, target));
      } else {
        undo.push(() => rmSync(target, { force: true }));
      }
    }
  } catch (error) {
    const failures = [];
    for (const restore of undo.reverse()) {
      try {
        restore();
      } catch (failure) {
        failures.push(failure);
      }
    }
    if (failures.length) {
      keepBackups = true;
      throw new AggregateError([error, ...failures], "Rollback incomplete. Recover originals from " + stage);
    }
    throw error;
  } finally {
    if (!keepBackups) {
      rmSync(stage, { recursive: true, force: true });
    }
  }
}

/** Update selected themes, or audit the entire versioned set without writing. */
export async function previews(dir: string, plan: Manifest, option: string, render: Render): Promise<void> {
  const path = join(dir, "manifest.json");
  const original = existsSync(path) ? readFileSync(path, "utf8") : "";
  const previous: Manifest = JSON.parse(original || "{}");
  const current = { ...previous };
  const single = option !== "" && option !== "--all" && option !== "--check";
  if (single && !Object.hasOwn(plan, option)) {
    throw new Error("Unknown theme: " + option);
  }
  const required = new Set(Object.entries(plan).flatMap(([name, entry]) =>
    Object.keys(entry.files).map(file => join(name, file))));
  const extra = existsSync(dir) ? readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter(file => !file.isDirectory())
    .map(file => relative(dir, join(file.parentPath, file.name)))
    .filter(file => file !== "manifest.json" && !required.has(file)) : [];
  const obsolete = Object.keys(current).filter(name => !Object.hasOwn(plan, name));
  const missing = stale(dir, plan, current);
  if (option === "--check") {
    const problems = [...missing, ...obsolete, ...extra];
    if (problems.length) {
      throw new Error("Stale previews: " + problems.join(", "));
    }
    return;
  }
  const queue = option === "--all" ? Object.keys(plan) : missing;
  const selected = single ? [option] : queue;
  const managed = new Set(Object.entries(current).flatMap(([name, entry]) =>
    Object.keys(entry.files ?? {}).map(file => name + "/" + file)));
  const errors: string[] = [];
  const changes = new Map<string, Buffer | null>();
  // Bound simultaneous displays and keep completed themes resumable.
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let name = selected.shift(); name; name = selected.shift()) {
      const entry = plan[name];
      if (!entry) {
        continue;
      }
      try {
        const images = await renderTheme(dir, name, entry, render);
        for (const [file, bytes] of images) {
          changes.set(file, bytes);
        }
        current[name] = entry;
        console.log("Captured", name);
      } catch (error) {
        errors.push(String(error));
        console.error(String(error));
      }
    }
  }));
  if (errors.length) {
    // Pruning waits for a successful run. Retain ownership of modes still on disk.
    for (const [name, entry] of Object.entries(current)) {
      if (entry !== previous[name]) {
        current[name] = { ...entry, files: { ...previous[name]?.files, ...entry.files } };
      }
    }
  } else {
    for (const path of extra) {
      if (single && !path.startsWith(option + "/")) {
        continue;
      }
      if (managed.has(path) && /^[\w+-][\w.+-]*\/(dark|light|light-variant)\.png$/.test(path)) {
        changes.set(path, null);
      }
    }
    if (!single) {
      for (const name of obsolete) {
        delete current[name];
      }
    }
  }
  const sorted = Object.fromEntries(Object.keys(current).sort().map(name => [name, current[name]]));
  const json = JSON.stringify(sorted, null, 2) + "\n";
  if (original !== json && Object.keys(current).length) {
    changes.set("manifest.json", Buffer.from(json));
  }
  publish(dir, changes);
  if (errors.length) {
    throw new Error(`${errors.length} theme captures failed`);
  }
}
