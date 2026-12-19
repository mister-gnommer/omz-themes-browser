import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { test } from "node:test";
import { CATALOG_FILE, ROOT } from "./paths.ts";
import { buildSite } from "./site-build.ts";
import { tempDir } from "./test-helpers.ts";

// A scheme (https:, data:), protocol-relative (//host) or root-absolute (/x) reference
// would break serving from a subpath or reach a third party.
const NOT_RELATIVE = /^([a-z][a-z0-9+.-]*:|\/)/i;

/**
 * Collects the URLs the page loads as resources: script and image sources, stylesheet links
 * and CSS `url()` values. Anchor hrefs are navigation, not loads, so they are left out.
 */
function resourceUrls(html: string, css: string): string[] {
  const sources = [...html.matchAll(/\ssrc="([^"]*)"/g)].map((m) => m[1] ?? "");
  const links = [...html.matchAll(/<link\b[^>]*\shref="([^"]*)"/g)].map((m) => m[1] ?? "");
  const cssUrls = [...css.matchAll(/url\(\s*['"]?([^'")]*)/g)].map((m) => m[1] ?? "");
  return [...sources, ...links, ...cssUrls];
}

test("the build compiles the page and copies the catalog and notices unchanged", async () => {
  const out = tempDir();
  await buildSite(relative(process.cwd(), out));

  const notices = readFileSync(join(out, "THIRD-PARTY-LICENSES.md"), "utf8");
  const svelte = readFileSync(join(ROOT, "node_modules/svelte/LICENSE.md"), "utf8").trim();
  assert.ok(notices.includes(svelte), "bundled Svelte license");

  const html = readFileSync(join(out, "index.html"), "utf8");
  const urls = resourceUrls(html, "");
  assert.ok(urls.some(url => url.endsWith(".js")));
  assert.ok(urls.some(url => url.endsWith(".css")));
  for (const url of urls) {
    assert.doesNotMatch(url, NOT_RELATIVE);
    const file = join(out, url);
    assert.ok(existsSync(file), file);
    if (!url.endsWith(".css")) continue;
    const css = readFileSync(file, "utf8");
    for (const asset of resourceUrls("", css)) {
      assert.doesNotMatch(asset, NOT_RELATIVE);
      assert.ok(existsSync(join(dirname(file), asset)), asset);
    }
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
});
