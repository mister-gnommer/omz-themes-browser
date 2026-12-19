import { cp, copyFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { build } from "vite";
import { CATALOG_FILE, ROOT, SITE_DIR } from "./paths.ts";

/**
 * Bundles the gallery and copies its committed data and notices offline.
 * @param destination emptied first, so callers must pass a folder the build owns
 */
export async function buildSite(destination: string): Promise<void> {
  const outDir = resolve(destination);
  await build({
    root: SITE_DIR,
    base: "./",
    plugins: [svelte()],
    publicDir: false,
    envDir: false,
    build: { outDir, emptyOutDir: true, license: { fileName: "THIRD-PARTY-LICENSES.md" } },
  });
  await copyFile(CATALOG_FILE, join(outDir, "themes.json"));
  for (const name of ["NOTICE", "LICENSE"]) {
    await copyFile(join(ROOT, name), join(outDir, name));
  }
  await cp(join(ROOT, "data", "previews"), join(outDir, "previews"), { recursive: true });
}
