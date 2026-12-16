import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { readCatalog, type Catalog } from "./catalog.ts";
import { countText, entryViews, footerView, paletteNote } from "./view.ts";

function realCatalog(): Catalog {
  const result = readCatalog(JSON.parse(readFileSync(new URL("../../data/themes.json", import.meta.url), "utf8")));
  assert.ok(typeof result !== "string", String(result));
  return result;
}

test("count text covers zero matches", () => {
  assert.equal(countText(0, 142), "0 of 142 themes");
  assert.equal(countText(142, 142), "142 of 142 themes");
});

test("an entry shows its true facts, links and .zshrc line", () => {
  const catalog = realCatalog();
  const agnoster = entryViews(catalog).find((e) => e.name === "agnoster");
  assert.ok(agnoster);
  assert.ok(agnoster.facts.includes("Needs Nerd Font"));
  assert.equal(agnoster.zshrc, 'ZSH_THEME="agnoster"');
  assert.equal(agnoster.source, catalog.themes.find((t) => t.name === "agnoster")?.source);
  assert.match(agnoster.wiki, /wiki\/Themes#agnoster$/);
});

test("palette note names the palette and the ratio", () => {
  assert.match(paletteNote(realCatalog()), /Tango .*3:1/);
});

test("footer links the pinned commit and the shipped notices", () => {
  const catalog = realCatalog();
  const footer = footerView(catalog);
  assert.equal(footer.commitUrl, `${catalog.repo}/tree/${catalog.commit}`);
  assert.equal(footer.license, "MIT");
  assert.match(footer.copyright, /^Copyright/);
  assert.deepEqual([footer.noticeHref, footer.licenseHref], ["NOTICE", "LICENSE"]);
});
