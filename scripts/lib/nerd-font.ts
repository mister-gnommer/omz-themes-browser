/**
 * Whether a code point is in a Unicode Private Use Area, where Nerd Font and Powerline glyphs live.
 */
export function isPrivateUse(cp: number): boolean {
  const bmp = cp >= 0xe000 && cp <= 0xf8ff;
  const planeA = cp >= 0xf0000 && cp <= 0xffffd;
  const planeB = cp >= 0x100000 && cp <= 0x10fffd;
  return bmp || planeA || planeB;
}

/**
 * Computes the `nerd-font` fact: true if the theme source contains a Private Use Area code point,
 * literally or as a `\uXXXX` / `\UXXXXXXXX` escape, anywhere in the file including comments.
 */
export function needsNerdFont(source: string): boolean {
  for (const ch of source) {
    if (isPrivateUse(ch.codePointAt(0) ?? 0)) {
      return true;
    }
  }
  for (const match of source.matchAll(/\\u([0-9a-fA-F]{4})|\\U([0-9a-fA-F]{4,8})/g)) {
    const hex = match[1] ?? match[2] ?? "";
    if (isPrivateUse(parseInt(hex, 16))) {
      return true;
    }
  }
  return false;
}
