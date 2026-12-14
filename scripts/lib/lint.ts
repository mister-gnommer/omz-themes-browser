import { findColorLiterals } from "./colors.ts";
import type { FactsRecord, Tag } from "./facts.ts";

export type LintIssue = { theme: string; rule: string; detail: string; message: string };

type TagRule = { tag: Tag; patterns: RegExp[] };

// Each pattern, when present in the (comment-stripped) source, means the tag must be true.
// Only the "present ⇒ true" direction is checked: absence proves nothing, since prompts can be built dynamically.
const TAG_RULES: TagRule[] = [
  { tag: "git-branch", patterns: [/\bgit_prompt_info\b/, /\bgit_current_branch\b/] },
  { tag: "git-status", patterns: [/\bgit_prompt_status\b/, /\bparse_git_dirty\b/] },
  // $USER is left out: themes often use it in comparisons rather than display it.
  { tag: "user", patterns: [/%n/, /\bwhoami\b/] },
  { tag: "host", patterns: [/%[mM]/, /\$\{?HOST(NAME)?\b/] },
  { tag: "time", patterns: [/%[*Tt@]/, /%D\{[^}]*%[HIklTRrX]/] },
  { tag: "exit-status", patterns: [/%\?/, /%\(\?/] },
  // `%0~` is the untruncated path; `\%/` is a `${x//\%/%%}` substitution, not a prompt escape.
  { tag: "path-full", patterns: [/%0?~/, /(?<!\\)%[d/]/] },
  // Bare %c is left out because vcs_info formats use it for "staged"; `%.` followed by a digit is printf precision.
  { tag: "path-short", patterns: [/%-?[1-9]\d*[~d/cC.]/, /%C/, /%\.(?!\d)/] },
  { tag: "venv", patterns: [/\bvirtualenv_prompt_info\b/, /\bconda_prompt_info\b/, /\$\{?VIRTUAL_ENV\b/, /\$\{?CONDA_DEFAULT_ENV\b/] },
  {
    tag: "language-version",
    patterns: [/\b(ruby|rvm|rbenv|chruby|nvm|pyenv|jenv)_prompt_info\b/],
  },
  { tag: "right-prompt", patterns: [/^\s*(?:export\s+)?(?:RPROMPT|RPS1)=(?!(?:''|"")\s*$)\S/m] },
];

/**
 * Removes what would cause false matches in every rule: full-line comments and `%%` (a literal
 * percent sign). Date formats are handled separately by `withoutDateFormats`.
 */
export function stripForLint(source: string): string {
  return source
    .split("\n")
    .filter((line) => !/^\s*#/.test(line))
    .join("\n")
    .replaceAll("%%", "");
}

/**
 * Empties `%D{...}` date formats, whose `%m`/`%d` mean month/day; used by every rule except `time`,
 * which needs the format to spot hour fields.
 */
function withoutDateFormats(source: string): string {
  return source.replace(/%D\{[^}]*\}/g, "%D{}");
}

function isWaived(record: FactsRecord, rule: string, detail: string): boolean {
  return (record.lintWaivers ?? []).some((w) => w.rule === rule && w.detail === detail);
}

/**
 * Cross-checks a record's judged facts against deterministic patterns in the theme source.
 * @param source contents of the theme file
 * @returns contradictions not covered by a waiver in the record
 */
export function lintRecord(record: FactsRecord, source: string): LintIssue[] {
  const code = stripForLint(source);
  const codeNoDates = withoutDateFormats(code);
  const issues: LintIssue[] = [];

  for (const { tag, patterns } of TAG_RULES) {
    if (record.tags[tag]?.value) {
      continue;
    }
    const haystack = tag === "time" ? code : codeNoDates;
    for (const pattern of patterns) {
      const detail = haystack.match(pattern)?.[0].trim();
      if (detail && !isWaived(record, tag, detail)) {
        issues.push({ theme: record.theme, rule: tag, detail, message: `source has \`${detail}\` but ${tag} is false` });
        break;
      }
    }
  }

  // lib/theme-and-appearance.zsh defaults ZSH_THEME_GIT_PROMPT_DIRTY to "*", so git_prompt_info
  // shows dirty state unless the theme blanks the marker.
  const blanksDirty = /ZSH_THEME_GIT_PROMPT_DIRTY=(?:''|""|\s*$)/m.test(code);
  const defaultDirty = "git_prompt_info (default dirty marker)";
  const usesGitInfo = /\bgit_prompt_info\b/.test(code);
  if (usesGitInfo && !blanksDirty && !record.tags["git-status"].value && !isWaived(record, "git-status", defaultDirty)) {
    const alreadyReported = issues.some((i) => i.rule === "git-status");
    if (!alreadyReported) {
      issues.push({
        theme: record.theme,
        rule: "git-status",
        detail: defaultDirty,
        message: "git_prompt_info shows the library's default dirty marker `*` but git-status is false",
      });
    }
  }

  const recorded = new Set(record.colors.pairs.flatMap((p) => [p.fg, p.bg]));
  const reported = new Set<string>();
  for (const use of findColorLiterals(code)) {
    const detail = String(use.color);
    if (use.color === "default" || recorded.has(use.color) || reported.has(detail) || isWaived(record, "colors", detail)) {
      continue;
    }
    reported.add(detail);
    issues.push({
      theme: record.theme,
      rule: "colors",
      detail,
      message: `source uses color ${detail} (\`${use.literal}\`) but no recorded pair contains it`,
    });
  }
  return issues;
}
