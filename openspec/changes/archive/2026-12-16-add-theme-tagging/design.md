# Design

## Context

Greenfield repo: a README and an OpenSpec scaffold. At commit `c87fd60` Oh My Zsh ships 143 `*.zsh-theme` files. One of them, `random`, is a launcher, not a theme.

Most themes build their prompt from library helpers defined in `lib/`: `git_prompt_info` (111 themes), plus `ruby_prompt_info`, `virtualenv_prompt_info` and others. Library defaults matter too: `ZSH_THEME_GIT_PROMPT_DIRTY="*"` gives dirty-state output to themes that never mention it. A reader therefore needs `lib/` alongside each theme.

Color syntax, by number of themes:
- `$fg`/`$fg_bold`: 117
- `%F{}`: 22
- raw SGR escapes: 9
- `$FG[n]`: 8
- backgrounds: 7
- hex: 0

zsh's `colors` function maps `grey`/`gray` to black. Toolchain: Node 26, npm 11. The project must stay publish-ready (see proposal).

## Goals / Non-Goals

**Goals:**
- Every derived value is reproducible from committed data plus the pinned commit.
- Agents judge only what needs reading code. Anything a script can decide or check, a script decides or checks.
- Re-tagging touches only themes affected by an upstream, library or brief change.

**Non-Goals:**
- Running or rendering themes in a real shell.
- Automating the agent tagging step in CI. Tagging is a manual, harness-driven task.
- Distinguishing "always shown" from "conditionally shown". The user chose booleans that are true if ever shown.

## Decisions

### Split judged facts from computed values
Agents write only the judged parts of a record: the 12 tags and the color pairs, each with evidence and confidence. Scripts stamp `themeSha256`, `briefSha256` and `nerd-font`, and compute `light-friendly`/`dark-friendly` at build time. `lint-facts` then cross-checks the judged facts against source patterns. This keeps the non-deterministic surface to one well-briefed step with a mechanical safety net.

### Layout
```
data/source.json          # repo URL, commit, theme + lib sha256 baselines, exclusions
data/facts/<theme>.json   # one per theme
data/themes.json          # generated catalog, committed
tagging/BRIEF.md          # instructions for tagging agents
scripts/*.ts              # fetch, repin, stamp, lint, detect-changes, validate, build
.cache/omz/<commit>/      # fetched source, gitignored
```
One file per theme keeps diffs and incremental re-tags small. `themes.json` is committed so the future site builds with no network access or tooling.

### Fetch, verify, repin
- `fetch` downloads `codeload.github.com/ohmyzsh/ohmyzsh/tar.gz/<commit>` and extracts `themes/` and `lib/` into a temp dir, verifies hashes against `source.json`, then renames the dir to `.cache/omz/<commit>/`. A half-finished run never leaves a usable-looking cache. An existing cache is re-verified on every run; if it no longer matches, fetch deletes it and downloads again.
- `repin <commit>` writes the new commit as `pending` next to the current baseline and fetches it without verifying.
- `detect-changes` compares the pending tree against the baseline hashes.
- `repin --accept` promotes the pending commit and hashes to the baseline. It refuses while any facts record fails validation against the pending tree, because accepting erases the "lib changed" signal.
- `build --check` fails while a commit is pending, so CI never accepts a catalog built from an unverified tree.

This sequencing is why fetch cannot simply overwrite lib hashes.

### Library → theme mapping
For each changed `lib/*.zsh`, extract the function names (`name() {` / `function name`) and `ZSH_THEME_*` variables it defines, then grep themes for them. This is cheap, deterministic, and good enough to list themes for review. All of `lib/*.zsh` is tracked, which avoids guessing which helpers matter.

### Facts record shape
```json
{
  "theme": "robbyrussell",
  "themeSha256": "…",
  "briefSha256": "…",
  "nerd-font": false,
  "tags": {
    "git-branch": { "value": true, "confidence": "high", "evidence": "PROMPT calls git_prompt_info" }
  },
  "colors": {
    "pairs": [{ "fg": 1, "bg": "default" }, { "fg": 6, "bg": "default" }],
    "confidence": "high",
    "evidence": "fg_bold[red]/[green] arrow, fg[cyan] dir, fg_bold[blue] git"
  }
}
```
Evidence and confidence stay in facts files for review. The catalog carries values only.

### Spec is the source of truth for tag and color rules
`tagging/BRIEF.md` adds what agents need beyond the spec:
- the workflow
- a quick-reference color table
- pointers into `lib/` (git helpers, library defaults, `spectrum.zsh`)
- two worked examples
- the "answer `low` rather than guess" rule

A test asserts that every vocabulary tag name appears in the brief, so the two cannot silently diverge. The brief's hash is stamped into each record, so editing it surfaces stale records.

### Tooling
- Scripts run as `node scripts/x.ts` using Node's type stripping, with no build step. Tests use `node:test`.
- Dev dependencies are only `typescript` and `@types/node`, pinned exactly. `package-lock.json` is committed and CI uses `npm ci`.
- The Node version is pinned in `.nvmrc` and `engines`, because type stripping needs Node ≥ 23.
- The validator is hand-written against the fixed vocabulary. A schema library would be overkill for one flat record type.

### Legibility math
WCAG 2 relative luminance and contrast ratio. The palette table and the 3:1 threshold are constants written into `themes.json`.

The palette is a placeholder until data exists. With xterm's `#0000ee`, blue on black is about 2.4:1, so most blue-using themes would be marked not dark-friendly. Before the full tagging run, a `palette-report` script compares light/dark verdict counts on the pilot records under xterm, VS Code and Tango, and the user picks one. Changing the palette is one constant plus a rebuild.

### Tagging workflow (run from the harness)
1. **Pilot.** Pick about 10 hard themes (`agnoster`, `ys`, `avit`, `jonathan`, `refined`, `steeef`, `trapd00r`, `emotty`, `gallois`, `bureau`). Tag each twice with independent subagents and diff the two runs. Tighten the brief until the diffs are only `low`-confidence noise. Then run `palette-report` for the palette decision.
2. `detect-changes` lists the themes to tag (all of them on the first run).
3. The main session splits the list into batches of about 20, with one Sonnet-tier subagent per batch. Each subagent follows the brief, reads each theme plus `lib/`, and writes the judged fields.
4. `stamp` fills in the hashes and `nerd-font`. Then `validate` and `lint-facts` run, and lint contradictions are fixed.
5. The main session reviews every `low` fact against the source, then spot-checks 10 random records.
6. `build` regenerates the catalog.

### CI
A GitHub Actions workflow runs on pushes to `main` and on pull requests (a PR branch is not built twice):
- `npm ci`, fetch (with verification), `tsc --noEmit`, tests
- `validate`, `lint-facts`, `build --check`

Actions are pinned by commit SHA.

## Risks / Trade-offs

- [An agent misreads a theme that builds its prompt dynamically] → per-fact evidence and confidence, `lint-facts`, review of every `low`, a random spot check.
- [Batches interpret tags differently] → the pilot double-run diff, one shared brief, vocabulary enforcement.
- [Verdicts depend on the user's terminal palette, not ours] → the palette is chosen from data and recorded in the catalog. The UI will explain the assumption (later change).
- [The "true if ever shown" rule makes `must show user` match themes that show it only over SSH] → accepted by the user. The UI can note it.
- [Dim connector text, like `fino-time`'s `$FG[239]`, fails the "every pair" rule by design] → accepted. It is honest about readability, and the palette report will show the impact.
- [`nerd-font` also matches private-use glyphs that appear only in comments] → accepted as a rare false positive, kept for determinism.
- [Upstream renames a theme] → reported as one removal plus one addition. Acceptable at this scale.

## Pilot results (2026-12-14)

Two independent Sonnet runs tagged `agnoster ys avit jonathan refined steeef trapd00r emotty gallois bureau`. Across 120 tag values they disagreed once: `refined` `path-short`, where both runs had low confidence. They disagreed on one `agnoster` color pair, reachable only through the non-default `AGNOSTER_GIT_INLINE` option. The definitions both runs asked about were folded into the spec and brief:
- `precmd`-printed info lines count toward `two-line`
- a color-only dirty marker counts as `git-status`
- a repo-relative path counts as `path-short`
- window-title-only failure signals don't count as `exit-status`
- colors are recorded with theme options at their defaults

Run A's records, patched to the clarified definitions and re-stamped, became the facts for those 10 themes.

On those records, `lint-facts` found 6 hits. All were false positives, so the lint patterns were tightened:
- bare `%c` is vcs_info's "staged" marker
- `%.N` is printf precision
- `$USER` appears mostly in comparisons

The one that remains is an unused color variable in `trapd00r`, now covered by a lint waiver.

The palette decision moved after the full tagging run. Facts don't depend on the palette, and a report over all themes is more informative than one over 10.

## Palette decision (2026-12-14)

`palette-report` over all 142 records (light / dark / both friendly): xterm 2 / 49 / 2, Tango 19 / 115 / 18, VS Code 14 / 116 / 13. The user chose **Tango**. It is a common Linux default, and it is one palette for both modes, so the spec model is unchanged. VS Code switches palettes between light and dark editor themes. The code supports per-mode palettes, but the spec does not use them.

Light-friendly is rare under every palette. Most themes draw text in green, yellow or white, which falls below 3:1 on white. That reflects themes designed for dark terminals, not a modeling error.
