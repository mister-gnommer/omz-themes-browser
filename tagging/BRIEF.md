# Tagging brief

You tag Oh My Zsh themes by **reading their source**. Never run them. You record objective facts only. The `theme-catalog` and `theme-legibility` specs (`openspec/specs/`) are authoritative. This brief restates their rules for quick use; if the two ever disagree, the spec wins, and you report the conflict.

## Your job

For each theme name you are given:
1. Read `<tree>/themes/<name>.zsh-theme`. `<tree>` is the extracted source dir you are given.
2. Read whatever it relies on in `<tree>/lib/` (see "Library facts").
3. Write `data/facts/<name>.json` containing **only** `theme`, `tags` and `colors`. Scripts add `themeSha256`, `briefSha256` and `nerd-font` later. Do not write those fields or edit any other file.

If a fact cannot be settled by reading, set `"confidence": "low"` and say why in the evidence. **Answer `low` rather than guess.** `high` means you traced it in the source.

## Record format

```json
{
  "theme": "robbyrussell",
  "tags": {
    "two-line":         { "value": false, "confidence": "high", "evidence": "single-line PROMPT" },
    "right-prompt":     { "value": false, "confidence": "high", "evidence": "no RPROMPT/RPS1" },
    "user":             { "value": false, "confidence": "high", "evidence": "no %n/$USER" },
    "host":             { "value": false, "confidence": "high", "evidence": "no %m/%M/$HOST" },
    "git-branch":       { "value": true,  "confidence": "high", "evidence": "PROMPT calls git_prompt_info" },
    "git-status":       { "value": true,  "confidence": "high", "evidence": "ZSH_THEME_GIT_PROMPT_DIRTY shows ✗" },
    "time":             { "value": false, "confidence": "high", "evidence": "no time escapes" },
    "exit-status":      { "value": true,  "confidence": "high", "evidence": "%(?:green:red) arrow" },
    "path-full":        { "value": false, "confidence": "high", "evidence": "only %c" },
    "path-short":       { "value": true,  "confidence": "high", "evidence": "%c (last segment)" },
    "venv":             { "value": false, "confidence": "high", "evidence": "no venv helpers" },
    "language-version": { "value": false, "confidence": "high", "evidence": "no *_prompt_info version helpers" }
  },
  "colors": {
    "pairs": [
      { "fg": 2, "bg": "default" }, { "fg": 1, "bg": "default" },
      { "fg": 6, "bg": "default" }, { "fg": 4, "bg": "default" }, { "fg": 3, "bg": "default" }
    ],
    "confidence": "high",
    "evidence": "fg_bold green/red arrow, fg cyan %c, fg_bold blue git:(, fg red branch, fg yellow ✗"
  }
}
```

All 12 tags are required, and no other tags are allowed. Evidence is one short line that cites the construct.

## Tags

A tag is **true if the prompt can ever show the item**: inside a git repo, after a failed command, over SSH, as root, when an optional plugin or tool is active, or when a theme option enables it (e.g. `MLH_PRINT_TIME=true`). Otherwise it is false.

| Tag | True when | Not |
|---|---|---|
| `two-line` | the prompt block has ≥ 2 lines with visible content, counting lines a `precmd` hook prints just above the prompt | a single leading/trailing blank line (`'\n%~ $ '` is one line) |
| `right-prompt` | `RPROMPT` or `RPS1` is set to anything non-empty, even helper output only (`RPROMPT='$(git_prompt_info)'`) | `RPROMPT=''` |
| `user` | the user name: `%n`, `$USER`, `whoami`, including SSH-only or root-only | |
| `host` | the host name: `%m`, `%M`, `$HOST`, including SSH-only | |
| `git-branch` | the current branch name: `git_prompt_info`, `git_current_branch`, vcs_info `%b` | only a SHA or status symbols |
| `git-status` | working-tree or upstream state: dirty/clean marker or color change, staged, ahead/behind, `git_prompt_status`, vcs_info `%c`/`%u`. Includes the library default dirty marker (see below) | |
| `time` | wall-clock time of day: `%*`, `%T`, `%t`, `%@`, `%D{…%H…}` | date only, time since last commit, command duration |
| `exit-status` | the prompt visibly changes after a failed command: `%?`, `%(?..)`, a symbol or a color change | window-title-only changes |
| `path-full` | the whole working dir, with or without `~`: `%~`, `%d`, `%/`, `$PWD` | |
| `path-short` | less than the whole path: truncated, trailing segments, or relative to the repo root: `%c`, `%C`, `%.`, `%1~`, `%2~`, `${PWD:t}`, vcs_info `%r/%S` | |
| `venv` | the Python virtualenv or conda env name: `virtualenv_prompt_info`, `conda_prompt_info`, `$VIRTUAL_ENV` | |
| `language-version` | a language/runtime version: `ruby_prompt_info`, `rvm_prompt_info`, `rbenv_prompt_info`, `chruby_prompt_info`, `nvm_prompt_info`, `pyenv_prompt_info`, `jenv_prompt_info` | a venv name (that is `venv`) |

Line breaks: Oh My Zsh enables `prompt_subst`, so a `\` + newline inside a `'…'` or `"…"` prompt is a line **continuation** (no break). Inside `$'…'` the newline is **kept** (a break). Verified with zsh 5.9.

A prompt that shows the full path but truncates it past a length limit (`%N<…<%~`) has **both** `path-full` and `path-short`.

## Library facts

- `lib/theme-and-appearance.zsh` sets the defaults `ZSH_THEME_GIT_PROMPT_PREFIX="git:("`, `SUFFIX=")"`, **`DIRTY="*"`** and `CLEAN=""`. So `git_prompt_info` shows a dirty marker, which makes `git-status` true, unless the theme sets `ZSH_THEME_GIT_PROMPT_DIRTY` to empty.
- `lib/git.zsh`: `git_prompt_info` prints PREFIX + branch (or tag / short SHA) + `parse_git_dirty` + SUFFIX. `git_prompt_status` prints status symbols (`ZSH_THEME_GIT_PROMPT_ADDED`, `…_MODIFIED`, `…_AHEAD`, …).
- `lib/prompt_info_functions.zsh`: `*_prompt_info` functions are empty stubs until a plugin replaces them. They still count as slots, so the tag is true.
- `lib/spectrum.zsh`: `$FG[n]` / `$BG[n]` are 256-color index `n` (`$FG[208]` → 208).
- `oh-my-zsh.sh` sources the theme at top level, so file-level `local` variables are global and stay set at prompt time.
- Themes may define helpers inline, call `vcs_info` (check its `formats`/`actionformats`), or build `PROMPT` inside `precmd` functions. Follow every assignment to `PROMPT`/`PS1`/`RPROMPT`/`RPS1`.

## Colors

Record every distinct `{fg, bg}` pair the prompt (`PROMPT`/`PS1`, `RPROMPT`/`RPS1`, lines printed by `precmd`; not `PS2`/`PROMPT2`) can render, **across all environment branches**: 256-color vs 8-color fallbacks, light/dark settings, root vs user, SSH, success vs failure. Theme options (`AGNOSTER_GIT_INLINE`, user-overridable color variables) stay **at their defaults**. Don't record pairs reachable only by changing them. Values are an index `0–255` or `"default"`. Leave out pairs where both are `"default"`. Each pair appears once.

| Source | Value |
|---|---|
| names: `black` `red` `green` `yellow` `blue` `magenta` `cyan` `white` | 0 1 2 3 4 5 6 7 |
| `grey`, `gray` | **0** (zsh's `colors` maps them to black) |
| `default`, or `%f` / `$reset_color` | `"default"` |
| undefined names (`$fg[orange]`), typos (`$fg_blod[...]`) | `"default"`, colors confidence `low` |
| `$fg[x]`, `$fg_bold[x]`, `$fg_no_bold[x]` | fg = index of x (**bold records the base color**) |
| `$bg[x]`, `$bg_bold[x]`, `%K{x}` | bg = index of x |
| `%F{n}` / `%F{00n}` (zero-padded) / `%Fn` | fg = n |
| `$FG[n]`, `${FG[n]}` / `$BG[n]` | fg / bg = n |
| raw SGR `\e[…m`, `\033[…m`, `\x1b[…m` | 30–37 → fg 0–7, 90–97 → fg 8–15, 40–47 → bg 0–7, 100–107 → bg 8–15, `38;5;n` → fg n, `48;5;n` → bg n, `1;30` → fg 0 (bold is ignored) |
| `%S…%s` or SGR 7 (reverse video) | record the pair with fg and bg **swapped** |
| variable colors (`$fg[$NCOLOR]`, `%F{$CURRENT_BG}`) | every value the theme can assign to that variable |

Text with a foreground but no background gets `"bg": "default"`. Segment themes (powerline style) set both. Record the text color on the segment's background, plus the separator glyph's colors.

## Worked example: agnoster

`agnoster` builds segments with `prompt_segment <bg> <fg> <text>`. Each segment emits `%K{bg}%F{fg}`, and the separator `` is drawn with fg = the previous segment's bg on bg = the next one's. Its colors come from `AGNOSTER_*_BG/FG` variables with defaults near the top of the file, and from a `SOLARIZED_THEME` light/dark branch. Record pairs for every segment, every branch, and every separator transition (including to `default` at the end). Its `context` segment shows `%n@%m` only when `$USERNAME != $DEFAULT_USER` or over SSH, so `user` and `host` are true. Its git segment does not use `git_prompt_info`. It calls `git symbolic-ref` for the branch, `parse_git_dirty` to pick the dirty or clean segment colors, and vcs_info `%u%c` for staged/unstaged marks, so `git-branch` and `git-status` are true.
