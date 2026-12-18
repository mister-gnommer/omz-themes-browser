import { execFileSync } from "node:child_process";
import { cpSync, copyFileSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { CATALOG_FILE, ROOT, SITE_DIR } from "./paths.ts";

/** Files copied into the site as they are: [source, name in the output]. */
const COPIED: readonly [string, string][] = [
  [join(SITE_DIR, "index.html"), "index.html"],
  [join(SITE_DIR, "style.css"), "style.css"],
  [CATALOG_FILE, "themes.json"],
  [join(ROOT, "NOTICE"), "NOTICE"],
  [join(ROOT, "LICENSE"), "LICENSE"],
];

/**
 * Builds the deployable site into `outDir`: compiles the browser code with tsc and copies
 * the page, styles, catalog and notice files. Works offline.
 * @param outDir emptied first, so callers must pass a folder the build owns
 */
export function buildSite(outDir: string): void {
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  cpSync(join(ROOT, "data", "previews"), join(outDir, "previews"), { recursive: true });
  const tsc = join(ROOT, "node_modules", "typescript", "bin", "tsc");
  execFileSync(process.execPath, [tsc, "-p", SITE_DIR, "--outDir", outDir], { stdio: "inherit" });
  for (const [source, name] of COPIED) {
    copyFileSync(source, join(outDir, name));
  }
}
