import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { readCatalog, type Catalog } from "./catalog.ts";
import { countText, entryViews, footerParagraphs, paletteNote, settingLabel } from "./view.ts";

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

test("footer credits Oh My Zsh separately from the site, names its author and links commit and notices", () => {
  const catalog = realCatalog();
  const [credit = [], site = []] = footerParagraphs(catalog);
  const text = (p: typeof credit): string => p.map((s) => (typeof s === "string" ? s : s.text)).join("");
  const hrefs = [...credit, ...site].flatMap((s) => (typeof s === "string" ? [] : [s.href]));

  assert.ok(text(credit).includes(`Oh My Zsh is ${catalog.copyright}, released under the MIT license`));
  assert.match(text(site), /independent project by mister-gnommer, not affiliated with Oh My Zsh/);
  assert.doesNotMatch(text(site), /Copyright|©/);
  assert.deepEqual(hrefs, [
    `${catalog.repo}/tree/${catalog.commit}`,
    "NOTICE",
    "https://github.com/mister-gnommer",
    "LICENSE",
  ]);
});

test("preview paths and variant eligibility need only the catalog", () => {
  const views = entryViews(realCatalog());
  assert.equal(views.find(v => v.name === "Soliah")?.preview, "previews/Soliah/");
  assert.equal(views.find(v => v.name === "wezm+")?.preview, "previews/wezm%2B/");
  assert.deepEqual(views.filter(v => v.variant).map(v => v.name), ["agnoster", "blinks"]);
});

test("configured preview labels tolerate pending, incomplete and malformed metadata", () => {
  const manifest = { agnoster: { setting: "SOLARIZED_THEME=light" } };
  assert.equal(settingLabel(null, "agnoster"), "Setting unavailable");
  assert.equal(settingLabel(manifest, "agnoster"), "SOLARIZED_THEME=light");
  assert.equal(settingLabel(manifest, "blinks"), "Setting unavailable");
  assert.equal(settingLabel({ blinks: { setting: " " } }, "blinks"), "Setting unavailable");
});
