export const WIKI_THEMES_URL = "https://github.com/ohmyzsh/ohmyzsh/wiki/Themes";

/**
 * Returns the anchor GitHub derives from a heading, before collision suffixes.
 */
function slug(name: string): string {
  return name.toLowerCase().replace(/[^\p{L}\p{N}_-]/gu, "");
}

/**
 * Maps each theme name to its wiki themes-page URL, deriving the section anchor the way
 * GitHub does: later names that collide with an earlier anchor get `-1`, `-2` and so on.
 * @param names theme names in page order, which decides who gets the plain anchor
 */
export function wikiLinks(names: readonly string[]): Map<string, string> {
  const used = new Set<string>();
  const links = new Map<string, string>();
  for (const name of names) {
    const base = slug(name);
    let anchor = base;
    for (let n = 1; used.has(anchor); n++) {
      anchor = `${base}-${n}`;
    }
    used.add(anchor);
    links.set(name, `${WIKI_THEMES_URL}#${anchor}`);
  }
  return links;
}

/**
 * Returns the `.zshrc` line that selects a theme.
 */
export function zshrcLine(name: string): string {
  return `ZSH_THEME="${name}"`;
}
