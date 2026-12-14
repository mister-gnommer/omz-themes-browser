import assert from "node:assert/strict";
import { test } from "node:test";
import { findColorLiterals } from "./colors.ts";
import type { Tag } from "./facts.ts";
import { lintRecord } from "./lint.ts";
import { validRecord } from "./test-helpers.ts";

function rulesHit(source: string, tags: Partial<Record<Tag, boolean>> = {}): string[] {
  return lintRecord(validRecord("t", source, tags), source).map((i) => i.rule);
}

test("each tag rule fires when its pattern is present and the tag is false", () => {
  const cases: [Tag, string][] = [
    ["git-branch", "PROMPT='$(git_prompt_info)'\nZSH_THEME_GIT_PROMPT_DIRTY=''"],
    ["git-status", "PROMPT='$(git_prompt_status)'"],
    ["user", "PROMPT='%n '"],
    ["host", "PROMPT='@%m '"],
    ["time", "RPROMPT_TIME='%*'"],
    ["time", "X='%D{%H:%M}'"],
    ["exit-status", "PROMPT='%(?.ok.fail)'"],
    ["path-full", "PROMPT='%~ '"],
    ["path-short", "PROMPT='%2~ '"],
    ["path-short", "PROMPT='%. '"],
    ["venv", "PROMPT='$(virtualenv_prompt_info)'"],
    ["language-version", "PROMPT='$(ruby_prompt_info)'"],
    ["right-prompt", "RPROMPT='$(git_prompt_info)'\nZSH_THEME_GIT_PROMPT_DIRTY=''"],
  ];
  for (const [tag, source] of cases) {
    assert.ok(rulesHit(source).includes(tag), `${tag} should fire for ${source}`);
    assert.ok(!rulesHit(source, { [tag]: true }).includes(tag), `${tag} should pass when true`);
  }
});

test("no false hits from comments, %%, date formats or empty right prompts", () => {
  assert.deepEqual(rulesHit("# shows %n@%m\nPROMPT='100%% '"), []);
  assert.deepEqual(rulesHit("PROMPT='%D{%m-%d} '"), []);
  assert.deepEqual(rulesHit("RPROMPT=''\nRPS1=\"\""), []);
  assert.deepEqual(rulesHit("echo ${ref//\\%/%%}"), []);
  assert.ok(!rulesHit("PROMPT='%0~'").includes("path-short"));
  assert.deepEqual(rulesHit("zstyle ':vcs_info:*' formats ' %u%c'\nX=$(printf '%.9f' 1)"), []);
});

test("git_prompt_info implies git-status unless the dirty marker is blanked", () => {
  assert.ok(rulesHit("PROMPT='$(git_prompt_info)'", { "git-branch": true }).includes("git-status"));
});

test("color literals are normalized from every syntax", () => {
  const source = [
    "$fg[yellow] ${fg_bold[blue]} $fg_no_bold[red] $fg[grey] $bg[white]",
    "%F{001} %K{4} %F{208} ${FG[237]} $BG[017]",
    "%{\\e[0;94m%} \\033[38;5;215m \\e[1;30m \\e[42m \\e[38;2;40;50;60m",
    "$fg[orange] $fg[$NCOLOR] %F{$CURRENT_BG} $fg_bold[default]",
  ].join("\n");
  const found = findColorLiterals(source).map((u) => `${u.role}:${u.color}`);
  assert.deepEqual(found.sort(), [
    "bg:17", "bg:2", "bg:4", "bg:7",
    "fg:0", "fg:0", "fg:1", "fg:1", "fg:12", "fg:208", "fg:215", "fg:237", "fg:3", "fg:4", "fg:default",
  ].sort());
});

test("unrecorded color is reported once, recorded or waived colors pass", () => {
  const source = "PROMPT='$fg[red]%#$fg[red] $fg[cyan]'";
  const issues = lintRecord(validRecord("t", source, {}, [{ fg: 1, bg: "default" }]), source);
  assert.deepEqual(issues.map((i) => `${i.rule}:${i.detail}`), ["colors:6"]);

  const waived = {
    ...validRecord("t", source, {}, [{ fg: 1, bg: "default" }]),
    lintWaivers: [{ rule: "colors", detail: "6", reason: "dead code branch" }],
  };
  assert.deepEqual(lintRecord(waived, source), []);
});
