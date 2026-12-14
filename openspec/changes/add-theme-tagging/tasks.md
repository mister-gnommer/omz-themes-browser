# Tasks

## 1. Tooling setup

- [x] 1.1 Add `package.json` with: private, `"type": "module"`, `"license": "MIT"`, `engines.node`, exact-pinned `typescript` and `@types/node`, and npm scripts `fetch`, `repin`, `stamp`, `lint-facts`, `detect-changes`, `validate`, `build`, `palette-report`, `typecheck`, `test`. Also add `.nvmrc`, `tsconfig.json` (`--noEmit`), and a committed `package-lock.json`. Verify `npm ci` succeeds and `npm run typecheck` passes.
- [x] 1.2 Add `.cache/` to `.gitignore`. Verify `git status` stays clean after creating `.cache/x`.

## 2. Pinned source: fetch, verify, repin

- [x] 2.1 Create `data/source.json` with the repo URL, the current OMZ master commit, the exclusion list (`random`, with a reason), and theme and lib hash baselines. Verify the file parses and the commit exists upstream.
- [x] 2.2 Implement `scripts/fetch.ts`: tarball download, extraction to a temp dir, hash verification, atomic rename into `.cache/omz/<commit>/`, no-op when present. Verify with tests: a mismatched hash exits non-zero and names the file, and an interrupted extraction leaves no cache dir. Assert against the directory listing, not a hard-coded theme count.
- [x] 2.3 Implement `scripts/repin.ts` (`<commit>` writes a pending commit and fetches it unverified; `--accept` promotes it to the baseline). Verify a test shows the baseline lib hashes unchanged until `--accept`.

## 3. Facts records: validation, stamping

- [x] 3.1 Define the record types, the 12-tag judged vocabulary and the color value type in a shared module. Verify `npm run typecheck` passes.
- [x] 3.2 Implement `scripts/validate.ts`. Verify with `node:test` fixture cases for each validation failure scenario in the `theme-catalog` spec: missing or orphan record, unknown or missing tag, missing evidence, bad color value, stale theme hash, excluded file present.
- [x] 3.3 Implement `scripts/stamp.ts` (writes `themeSha256`, `briefSha256` and the computed `nerd-font`). Verify with tests for: a literal PUA glyph, `$''`, `\U000f0000`, a PUA glyph in a comment (true), and `➜`/`✔`/emoji (false).

## 4. Fact lint

- [x] 4.1 Implement `scripts/lint-facts.ts` with the pattern rules from the `Fact lint` requirement. The color-literal rule must cover every syntax in `Color normalization`, including grey→0, bright SGR and `$FG[n]`. Verify with fixture tests for each rule, both triggering and not triggering.

## 5. Change detection

- [x] 5.1 Implement `scripts/detect-changes.ts`. It reports new, changed and removed themes, records with a stale brief hash, and changed lib files with the themes that reference their functions and `ZSH_THEME_*` variables. With no facts yet, it lists every theme. Verify with fixture tests for each category, including "unchanged themes not listed".

## 6. Legibility

- [x] 6.1 Implement the legibility module: palette table, cube and grayscale formula, `default` resolution per mode, WCAG contrast, 3:1 threshold, and the empty-means-friendly rule. Verify with tests for each `theme-legibility` scenario (208 → `#ff8700`, yellow on white ≈ 1.7, black/white = 21, order independence).
- [x] 6.2 Implement `scripts/palette-report.ts`: light/dark verdict counts over the existing records, under the xterm, VS Code and Tango palettes. Verify it runs on fixture records and prints one row per palette.

## 7. Catalog build

- [x] 7.1 Implement `scripts/build.ts` → `data/themes.json` containing: source repo and commit, attribution (OMZ copyright line, MIT), palette name, threshold, and entries sorted by name with source link, tag values, `nerd-font` and verdicts. No evidence or confidence; stable key order; trailing newline. Add `--check` mode. Verify with tests: two builds are byte-identical, and `--check` exits non-zero after a fixture fact changes.

## 8. Tagging brief and pilot

- [x] 8.1 Write `tagging/BRIEF.md`: the workflow, a pointer to the spec as authoritative, a quick-reference color table (including grey→0, undefined names, bright SGR, bold → base, reverse video, environment branches), pointers into `lib/` (git helpers, `ZSH_THEME_GIT_PROMPT_DIRTY` default, `spectrum.zsh`), the record format with two worked examples (`robbyrussell`, `agnoster`), and the "answer `low` rather than guess" rule. Verify with a test that every vocabulary tag name appears in the brief.
- [x] 8.2 Pilot: tag `agnoster`, `ys`, `avit`, `jonathan`, `refined`, `steeef`, `trapd00r`, `emotty`, `gallois`, `bureau` twice with independent Sonnet subagents, then diff. Tighten the brief until disagreements are limited to `low`-confidence facts. Verify by recording the final diff summary in the change's working notes.
- [x] 8.3 Run `palette-report` on all records once 9.1 is done (facts are palette-independent) and present the counts to the user, who picks the palette. Verify the chosen palette is set as the constant and named in the spec's palette requirement.

## 9. Tag all themes

- [x] 9.1 Run the tagging workflow from design.md (batches of about 20, Sonnet tier), then `stamp`. Verify `validate` and `lint-facts` pass with a record for every theme in the set.
- [x] 9.2 Review every `low`-confidence fact against the source, correct or confirm it, and spot-check 10 random records in full. Verify by listing any remaining `low` facts, each with a reason it stays `low`.
- [ ] 9.3 Run `build` and commit `data/themes.json`. Verify `build --check` passes.

## 10. Publish readiness

- [x] 10.1 Add an MIT `LICENSE` for the project, and a `NOTICE` with Oh My Zsh's MIT text and copyright line ("Copyright (c) 2009-2026 Robby Russell and contributors"), the pinned commit, a statement that theme files are not redistributed, and a statement that facts quote short source fragments as evidence. Verify both files exist.
- [x] 10.2 Update the README: what the data is, the refresh workflow (fetch → repin → detect-changes → tag → stamp → lint → build → `repin --accept`), a note that palette changes require a rebuild, and attribution linking to `NOTICE`. Verify every documented command runs as written.
- [ ] 10.3 Add a GitHub Actions workflow with SHA-pinned actions that runs `npm ci`, fetch, typecheck, tests, validate, lint-facts and `build --check`. Verify it passes on a pushed branch, and fails on a throwaway commit that edits a fact without a rebuild.

## Workflow follow-up

- Archive the change once the catalog is committed and CI is green.
