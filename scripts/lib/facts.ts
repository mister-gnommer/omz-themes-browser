import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { FACTS_DIR } from "./paths.ts";

export const TAGS = [
  "two-line",
  "right-prompt",
  "user",
  "host",
  "git-branch",
  "git-status",
  "time",
  "exit-status",
  "path-full",
  "path-short",
  "venv",
  "language-version",
] as const;

export type Tag = (typeof TAGS)[number];
export type Confidence = "high" | "low";
/** 256-color index (0–255) or the terminal's own color. */
export type Color = number | "default";
export type ColorPair = { fg: Color; bg: Color };

export type JudgedTag = { value: boolean; confidence: Confidence; evidence: string };

/** A deliberate exception to a lint rule, with the reason a reviewer accepted it. */
export type LintWaiver = { rule: string; detail: string; reason: string };

export type FactsRecord = {
  theme: string;
  themeSha256: string;
  briefSha256: string;
  "nerd-font": boolean;
  tags: Record<Tag, JudgedTag>;
  colors: { pairs: ColorPair[]; confidence: Confidence; evidence: string };
  lintWaivers?: LintWaiver[];
};

/**
 * Path of a theme's facts file.
 */
export function factsPath(theme: string, dir: string = FACTS_DIR): string {
  return join(dir, `${theme}.json`);
}

/**
 * Names of all themes that have a facts file, sorted.
 */
export function listFacts(dir: string = FACTS_DIR): string[] {
  if (!existsSync(dir)) {
    return [];
  }
  return readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => f.slice(0, -".json".length))
    .sort();
}

/**
 * Reads a facts file without validating it; callers that need guarantees run validation first.
 */
export function readFacts(theme: string, dir: string = FACTS_DIR): FactsRecord {
  return JSON.parse(readFileSync(factsPath(theme, dir), "utf8"));
}

/**
 * Writes a facts file with stable formatting.
 */
export function writeFacts(record: FactsRecord, dir: string = FACTS_DIR): void {
  writeFileSync(factsPath(record.theme, dir), JSON.stringify(record, null, 2) + "\n");
}
