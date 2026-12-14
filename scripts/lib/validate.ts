import { readFileSync } from "node:fs";
import { factsPath, listFacts, TAGS } from "./facts.ts";
import { needsNerdFont } from "./nerd-font.ts";
import { verifyTree } from "./fetch.ts";
import { baselineHashes, exclusionErrors, hashThemes, themePath, themeSet, type Source } from "./source.ts";

const RECORD_KEYS = new Set(["theme", "themeSha256", "briefSha256", "nerd-font", "tags", "colors", "lintWaivers"]);
const TAG_SET = new Set<string>(TAGS);
const SHA256 = /^[0-9a-f]{64}$/;

function isObject(x: unknown): x is Record<string, unknown> {
  return typeof x === "object" && x !== null && !Array.isArray(x);
}

function isNonEmptyString(x: unknown): x is string {
  return typeof x === "string" && x.trim() !== "";
}

function isColor(x: unknown): boolean {
  if (x === "default") {
    return true;
  }
  if (typeof x !== "number" || !Number.isInteger(x)) {
    return false;
  }
  return x >= 0 && x <= 255;
}

/**
 * Checks the `confidence` and `evidence` of a judged fact.
 * @returns error messages, empty when valid
 */
function judgedErrors(fact: Record<string, unknown>, label: string): string[] {
  const errors: string[] = [];
  if (fact.confidence !== "high" && fact.confidence !== "low") {
    errors.push(`${label}: confidence must be "high" or "low"`);
  }
  if (!isNonEmptyString(fact.evidence)) {
    errors.push(`${label}: evidence is empty`);
  }
  return errors;
}

/**
 * Checks that `tags` holds exactly the vocabulary, each with a boolean value and valid evidence.
 * @returns error messages, empty when valid
 */
function tagErrors(tags: unknown): string[] {
  if (!isObject(tags)) {
    return ["tags: must be an object"];
  }
  const errors: string[] = [];
  for (const key of Object.keys(tags)) {
    if (!TAG_SET.has(key)) {
      errors.push(`tags: unknown tag "${key}"`);
    }
  }
  for (const tag of TAGS) {
    const fact = tags[tag];
    if (!isObject(fact)) {
      errors.push(`tags: missing tag "${tag}"`);
      continue;
    }
    if (typeof fact.value !== "boolean") {
      errors.push(`tags.${tag}: value must be a boolean`);
    }
    errors.push(...judgedErrors(fact, `tags.${tag}`));
  }
  return errors;
}

/**
 * Checks the color list: evidence, and pairs of valid colors that are not both `default`.
 * @returns error messages, empty when valid
 */
function colorErrors(colors: unknown): string[] {
  if (!isObject(colors)) {
    return ["colors: must be an object"];
  }
  const errors = judgedErrors(colors, "colors");
  if (!Array.isArray(colors.pairs)) {
    return [...errors, "colors.pairs: must be an array"];
  }
  colors.pairs.forEach((pair: unknown, i) => {
    if (!isObject(pair) || !isColor(pair.fg) || !isColor(pair.bg)) {
      errors.push(`colors.pairs[${i}]: fg and bg must be 0–255 or "default"`);
      return;
    }
    if (pair.fg === "default" && pair.bg === "default") {
      errors.push(`colors.pairs[${i}]: default-on-default pairs must be omitted`);
    }
  });
  return errors;
}

/**
 * Checks optional lint waivers: each needs a rule, the matched detail and a reason.
 * @returns error messages, empty when valid
 */
function waiverErrors(waivers: unknown): string[] {
  if (waivers === undefined) {
    return [];
  }
  if (!Array.isArray(waivers)) {
    return ["lintWaivers: must be an array"];
  }
  return waivers.flatMap((w: unknown, i) => {
    const valid = isObject(w) && isNonEmptyString(w.rule) && isNonEmptyString(w.detail) && isNonEmptyString(w.reason);
    return valid ? [] : [`lintWaivers[${i}]: rule, detail and reason are required`];
  });
}

/**
 * Checks one facts record's shape against the vocabulary and value rules.
 * @param raw parsed JSON of the facts file
 * @param name theme name the file is named after
 * @returns error messages prefixed with the theme name, empty when valid
 */
export function validateRecord(raw: unknown, name: string): string[] {
  if (!isObject(raw)) {
    return [`${name}: record must be an object`];
  }
  const errors: string[] = [];
  for (const key of Object.keys(raw)) {
    if (!RECORD_KEYS.has(key)) {
      errors.push(`unknown field "${key}"`);
    }
  }
  if (raw.theme !== name) {
    errors.push(`theme must be "${name}"`);
  }
  for (const key of ["themeSha256", "briefSha256"]) {
    const value = raw[key];
    if (typeof value !== "string" || !SHA256.test(value)) {
      errors.push(`${key}: missing or not a sha256 (run stamp)`);
    }
  }
  if (typeof raw["nerd-font"] !== "boolean") {
    errors.push("nerd-font: missing (run stamp)");
  }
  errors.push(...tagErrors(raw.tags), ...colorErrors(raw.colors), ...waiverErrors(raw.lintWaivers));
  return errors.map((e) => `${name}: ${e}`);
}

/**
 * Validates every facts record against the theme set of an extracted tree: presence, shape,
 * source hash and the stamped nerd-font fact. Also checks the exclusion list and, outside a
 * repin, that the tree still matches the pinned baseline.
 * @param tree extracted tree of the active commit
 * @returns error messages, empty when everything is valid
 */
export function validateAll(tree: string, source: Source, factsDir?: string): string[] {
  const themes = themeSet(tree, source);
  const hashes = hashThemes(tree);
  const facts = new Set(listFacts(factsDir));
  const errors: string[] = exclusionErrors(source, tree);

  const baseline = source.pending === null ? baselineHashes(source) : null;
  if (baseline) {
    errors.push(...verifyTree(tree, baseline).map((file) => `${file}: differs from the pinned source (re-fetch)`));
  }

  for (const theme of themes) {
    if (!facts.has(theme)) {
      errors.push(`${theme}: missing facts record`);
    }
  }
  for (const name of facts) {
    if (name in source.exclude) {
      errors.push(`${name}: excluded from the theme set but has a facts record`);
      continue;
    }
    if (!(name in hashes)) {
      errors.push(`${name}: orphan record, no such theme in the pinned source`);
      continue;
    }
    let raw: unknown;
    try {
      raw = JSON.parse(readFileSync(factsPath(name, factsDir), "utf8"));
    } catch (err) {
      errors.push(`${name}: invalid JSON (${err instanceof Error ? err.message : err})`);
      continue;
    }
    const shape = validateRecord(raw, name);
    errors.push(...shape);
    if (shape.length > 0 || !isObject(raw)) {
      continue;
    }
    if (raw.themeSha256 !== hashes[name]) {
      errors.push(`${name}: stale, theme file changed since it was tagged`);
    }
    if (raw["nerd-font"] !== needsNerdFont(readFileSync(themePath(tree, name), "utf8"))) {
      errors.push(`${name}: nerd-font does not match the source (run stamp)`);
    }
  }
  return errors;
}
