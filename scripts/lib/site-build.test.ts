import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { CATALOG_FILE, ROOT } from "./paths.ts";
import { buildSite } from "./site-build.ts";
import { tempDir } from "./test-helpers.ts";

test("the build compiles the page and copies the catalog and notices unchanged", () => {
  const out = tempDir();
  buildSite(out);

  for (const file of ["index.html", "main.js", "style.css"]) {
    assert.ok(existsSync(join(out, file)), file);
  }
  for (const [built, original] of [
    ["themes.json", CATALOG_FILE],
    ["NOTICE", join(ROOT, "NOTICE")],
    ["LICENSE", join(ROOT, "LICENSE")],
  ] as const) {
    assert.ok(readFileSync(join(out, built)).equals(readFileSync(original)), built);
  }

  const previews = join(ROOT, "data", "previews");
  const manifest: Record<string, { files: Record<string, string> }> = JSON.parse(readFileSync(join(previews, "manifest.json"), "utf8"));
  const images = Object.entries(manifest).flatMap(([name, entry]) => Object.keys(entry.files).map(file => join(name, file)));
  for (const file of ["manifest.json", ...images]) {
    assert.deepEqual(readFileSync(join(out, "previews", file)), readFileSync(join(previews, file)), file);
  }

  // Browsers can't load .ts modules, so every relative import must point at emitted .js.
  const imports = readdirSync(out)
    .filter((f) => f.endsWith(".js"))
    .flatMap((f) => [...readFileSync(join(out, f), "utf8").matchAll(/from\s+"(\.[^"]+)"/g)].map((m) => m[1] ?? ""));
  assert.ok(imports.length > 0);
  assert.deepEqual(imports.filter((i) => !i.endsWith(".js")), []);
});
