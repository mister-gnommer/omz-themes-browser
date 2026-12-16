import type { Catalog } from "./catalog.ts";
import { FACTS } from "./facts.ts";
import { wikiLinks, zshrcLine } from "./links.ts";

export type EntryView = {
  name: string;
  /** Labels of the facts that are true for the theme, in display order. */
  facts: string[];
  source: string;
  wiki: string;
  zshrc: string;
};

export type FooterView = {
  copyright: string;
  license: string;
  commitUrl: string;
  /** Abbreviated commit, for link text. */
  commitLabel: string;
  noticeHref: string;
  licenseHref: string;
};

/**
 * Returns the result count line, e.g. "12 of 142 themes".
 */
export function countText(matching: number, total: number): string {
  return `${matching} of ${total} themes`;
}

/**
 * Builds what each theme entry displays, in catalog order.
 */
export function entryViews(catalog: Catalog): EntryView[] {
  const wiki = wikiLinks(catalog.themes.map((t) => t.name));
  return catalog.themes.map((theme) => ({
    name: theme.name,
    facts: FACTS.filter((f) => theme.tags[f.key] === true).map((f) => f.label),
    source: theme.source,
    // wikiLinks was given every name above, so the lookup always succeeds.
    wiki: wiki.get(theme.name) ?? "",
    zshrc: zshrcLine(theme.name),
  }));
}

/**
 * Returns the note explaining what the light and dark verdicts assume.
 */
export function paletteNote(catalog: Catalog): string {
  const palette = catalog.palette.charAt(0).toUpperCase() + catalog.palette.slice(1);
  return `Light and dark verdicts assume the ${palette} terminal palette and a contrast ratio of at least ${catalog.threshold}:1 for every colored part of the prompt.`;
}

/**
 * Builds the attribution footer's content.
 */
export function footerView(catalog: Catalog): FooterView {
  return {
    copyright: catalog.copyright,
    license: catalog.license,
    commitUrl: `${catalog.repo}/tree/${catalog.commit}`,
    commitLabel: catalog.commit.slice(0, 7),
    noticeHref: "NOTICE",
    licenseHref: "LICENSE",
  };
}
