import { execFile, execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { promisify } from "node:util";
import { ROOT, treeDir } from "./paths.ts";
import { sha256, type Source } from "./source.ts";
import { REFERENCE_PALETTE } from "./legibility.ts";
import { lightVariants } from "./light-variants.ts";

const recipe = join(ROOT, "scripts/preview");
const cache = join(ROOT, ".cache");
const font = "https://raw.githubusercontent.com/ryanoasis/nerd-fonts/v3.4.0/patched-fonts/JetBrainsMono/NoLigatures/Regular/JetBrainsMonoNLNerdFontMono-Regular.ttf";
const fontHash = "d83b3639f2a78e6d6da2cc2a7de4c2fc6817819a2199a6213790b3f7573710d1";
const files = ["Containerfile", "session.zsh", "capture.sh"];
const run = promisify(execFile);

/** Refuse an incomplete repin before selecting any executable files. */
export function runtimeInputs(source: Source): Map<string, string> {
  const [header, ...lines] = readFileSync(join(recipe, "runtime.sha256"), "utf8").trim().split("\n");
  if (source.pending || !source.commit || header !== "# " + source.commit) {
    throw new Error("Finish repin and verify runtime.sha256 before generating previews");
  }
  const inputs = new Map<string, string>();
  for (const line of lines) {
    const [hash, name] = line.split("  ");
    if (!hash || !name || !/^[a-f0-9]{64}$/.test(hash) || name.includes("..") || name.startsWith("/")) {
      throw new Error("Invalid runtime.sha256 entry: " + line);
    }
    inputs.set(name, hash);
  }
  for (const [file, hash] of Object.entries(source.lib)) {
    if (!/^[\w.-]+\.zsh$/.test(file)) {
      throw new Error("Invalid library name: " + file);
    }
    inputs.set("lib/" + file, hash);
  }
  return inputs;
}

/** Include the rendering environment even in checks on machines without Podman. */
export function rendererHash(runtimeFile = import.meta.filename): string {
  const runtime = sha256(readFileSync(runtimeFile));
  const recipeHashes = files.map(file => sha256(readFileSync(join(recipe, file))));
  return sha256(JSON.stringify([runtime, fontHash, REFERENCE_PALETTE, ...recipeHashes]));
}

/** Read a required file and reject bytes outside the accepted pin. */
export function verifiedBytes(path: string, hash: string): Buffer {
  const bytes = readFileSync(path);
  if (sha256(bytes) !== hash) {
    throw new Error("Preview hash mismatch: " + path);
  }
  return bytes;
}

/** Build an image from a fresh context so stray files cannot enter the shell. */
export function buildImage(source: Source, inputs: Map<string, string>, names: string[]): string {
  const revision = source.commit;
  if (!revision) {
    throw new Error("Missing pin");
  }
  const tree = treeDir(revision);
  const extras = join(cache, "runtime", revision);
  mkdirSync(extras, { recursive: true });
  const paths = [...inputs.keys()].filter(name => !name.startsWith("lib/"));
  if (paths.some(path => !existsSync(join(extras, path)))) {
    const url = source.repo.replace("https://github.com/", "https://codeload.github.com/") + "/tar.gz/" + revision;
    const archive = execFileSync("curl", ["-fsSL", "--max-time", "60", url], { maxBuffer: 32 << 20 });
    execFileSync("tar", ["-xz", "-C", extras, "--strip-components=1", ...paths.map(p => `ohmyzsh-${revision}/${p}`)], { input: archive });
  }
  const fontFile = join(cache, "jetbrains-" + fontHash + ".ttf");
  if (!existsSync(fontFile)) {
    writeFileSync(fontFile, execFileSync("curl", ["-fsSL", "--max-time", "60", font], { maxBuffer: 8 << 20 }));
  }
  const context = mkdtempSync(join(cache, "preview-"));
  try {
    writeFileSync(join(context, "font.ttf"), verifiedBytes(fontFile, fontHash));
    for (const file of files) {
      writeFileSync(join(context, file), readFileSync(join(recipe, file)));
    }
    const sources = new Map(inputs);
    for (const name of names) {
      const hash = source.themes[name];
      if (!hash) {
        throw new Error("Missing source for " + name);
      }
      sources.set("themes/" + name + ".zsh-theme", hash);
    }
    for (const [path, hash] of sources) {
      const from = paths.includes(path) ? extras : tree;
      const to = join(context, "omz", path);
      mkdirSync(dirname(to), { recursive: true });
      writeFileSync(to, verifiedBytes(join(from, path), hash));
    }
    const output = execFileSync("podman", ["build", "--quiet", context], { encoding: "utf8" });
    const image = output.trim().split("\n").at(-1);
    if (!image) {
      throw new Error("Podman did not return an image ID");
    }
    return image;
  } finally {
    rmSync(context, { recursive: true, force: true });
  }
}

/** Collect a single PNG over stdout without exposing host paths to the container. */
export async function capture(image: string, name: string, mode: string): Promise<Buffer> {
  const palette = mode === "dark" ? REFERENCE_PALETTE.dark : REFERENCE_PALETTE.light;
  const { stdout } = await run("podman", ["run", "--pull=never", "--rm", "--network=none", "--hostname=dev",
    "-e", "TANGO=" + palette.join(" "), "-e", "SETTING=" + (lightVariants.get(name) ?? ""), image, name, mode],
    { encoding: "buffer", timeout: 30000 });
  const signature = stdout.subarray(0, 8).toString("hex");
  const end = stdout.subarray(-8, -4).toString("ascii");
  if (signature !== "89504e470d0a1a0a" || end !== "IEND") {
    throw new Error("Invalid PNG");
  }
  return stdout;
}
