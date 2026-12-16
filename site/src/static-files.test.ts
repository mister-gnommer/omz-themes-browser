import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const css = readFileSync(new URL("../style.css", import.meta.url), "utf8");

// A scheme (https:, data:), protocol-relative (//host) or root-absolute (/x) reference
// would break serving from a subpath or reach a third party.
const NOT_RELATIVE = /^([a-z][a-z0-9+.-]*:|\/)/i;

/**
 * Collects the URLs the page loads as resources: script and image sources, stylesheet links
 * and CSS `url()` values. Anchor hrefs are navigation, not loads, so they are left out.
 */
function resourceUrls(): string[] {
  const sources = [...html.matchAll(/\ssrc="([^"]*)"/g)].map((m) => m[1] ?? "");
  const links = [...html.matchAll(/<link\b[^>]*\shref="([^"]*)"/g)].map((m) => m[1] ?? "");
  const cssUrls = [...css.matchAll(/url\(\s*['"]?([^'")]*)/g)].map((m) => m[1] ?? "");
  return [...sources, ...links, ...cssUrls];
}

test("the page loads its own files by relative URL only", () => {
  const urls = resourceUrls();
  assert.ok(urls.includes("main.js") && urls.includes("style.css"));
  assert.deepEqual(urls.filter((u) => NOT_RELATIVE.test(u)), []);
});

test("hidden entries stay hidden whatever display rules apply", () => {
  assert.match(css, /\[hidden\]\s*\{\s*display:\s*none\s*!important;?\s*\}/);
});
