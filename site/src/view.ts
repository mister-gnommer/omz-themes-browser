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
  preview: string;
  variant: boolean;
};

export type Link = { href: string; text: string };

/** A footer paragraph: plain text interleaved with links. */
export type Paragraph = (string | Link)[];

/** Named in the footer as a mention, deliberately without a copyright notice. */
const AUTHOR: Link = { href: "https://github.com/mister-gnommer", text: "mister-gnommer" };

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
    preview: `previews/${encodeURIComponent(theme.name)}/`,
    variant: theme.tags["light-variant"] === true,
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
 * Builds the footer's paragraphs: first the Oh My Zsh credit, with its copyright introduced as
 * Oh My Zsh's, then a separate statement that this site is independent and has its own license,
 * so the credit can't be read as authorship of the site.
 */
export function footerParagraphs(catalog: Catalog): Paragraph[] {
  const commit = { href: `${catalog.repo}/tree/${catalog.commit}`, text: catalog.commit.slice(0, 7) };
  return [
    [
      "Theme data is derived from the themes bundled with Oh My Zsh at commit ",
      commit,
      `. Oh My Zsh is ${catalog.copyright}, released under the ${catalog.license} license; see `,
      { href: "NOTICE", text: "NOTICE" },
      ".",
    ],
    [
      "This browser is an independent project by ",
      AUTHOR,
      ", not affiliated with Oh My Zsh. Its code is MIT-licensed; see ",
      { href: "LICENSE", text: "LICENSE" },
      ".",
    ],
  ];
}

export function settingLabel(manifest: unknown, name: string): string {
  const entry = (manifest as Record<string, { setting?: unknown }> | null)?.[name];
  const value = entry?.setting;
  return typeof value === "string" && value.trim() ? value : "Setting unavailable";
}
