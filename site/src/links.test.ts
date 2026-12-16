import assert from "node:assert/strict";
import { test } from "node:test";
import { wikiLinks, WIKI_THEMES_URL, zshrcLine } from "./links.ts";

test("wiki anchors are lowercased and colliding names get suffixes in page order", () => {
  const links = wikiLinks(["agnoster", "Soliah", "wezm", "wezm+"]);
  assert.equal(links.get("agnoster"), `${WIKI_THEMES_URL}#agnoster`);
  assert.equal(links.get("Soliah"), `${WIKI_THEMES_URL}#soliah`);
  assert.equal(links.get("wezm"), `${WIKI_THEMES_URL}#wezm`);
  assert.equal(links.get("wezm+"), `${WIKI_THEMES_URL}#wezm-1`);
});

test("the .zshrc line quotes the theme name", () => {
  assert.equal(zshrcLine("agnoster"), 'ZSH_THEME="agnoster"');
});
