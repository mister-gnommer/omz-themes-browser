export const lightVariants = new Map([
  ["agnoster", "SOLARIZED_THEME=light"],
  ["blinks", "SOLARIZED_THEME=light"],
]);

/** Catch renamed or removed themes when repinning. */
export function checkVariants(themes: string[]): void {
  for (const name of lightVariants.keys()) {
    if (!themes.includes(name)) {
      throw new Error(`Unknown light variant: ${name}`);
    }
  }
}
