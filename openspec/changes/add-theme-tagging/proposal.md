# Proposal

## Why

The browser needs to filter Oh My Zsh themes by what their prompt shows. The OMZ wiki only has screenshots and no structured metadata. We need a committed, deterministic data file describing every bundled theme. It is produced once and refreshed only for themes that change upstream, so the site never parses themes at runtime.

## What Changes

- Pin one Oh My Zsh commit as the single source for bundled themes. A fetch script downloads that commit's theme and library files into a gitignored cache and verifies them against recorded hashes. A repin command moves to a new commit.
- Add one committed facts file per theme. Its judged facts (what the prompt shows, its layout, the colors it uses) each carry evidence and a confidence level. Harness subagents produce them by reading the theme source, following a committed tagging brief. No subjective tags.
- Scripts compute everything that can be computed: source hashes, the `nerd-font` fact, and the `light-friendly`/`dark-friendly` verdicts, using a fixed reference palette and contrast threshold.
- A lint script cross-checks agent-judged facts against simple source patterns, to catch obvious misreads deterministically.
- Change detection lists new, changed and removed themes, library changes with the themes they affect, and records tagged under an outdated brief, so re-tagging stays incremental.
- A build merges everything into one committed `themes.json`. A check mode fails when it is stale, and CI enforces this.
- Publish readiness: an MIT `LICENSE` for the project, a `NOTICE` carrying Oh My Zsh's MIT notice, README attribution, and pinned tooling.

Out of scope: the browser UI and its tri-state filters (a later change), third-party themes, prompt previews or screenshots, and runtime fetching from GitHub.

## Capabilities

### New Capabilities
- `theme-catalog`: sourcing bundled themes from a pinned OMZ commit, the per-theme facts record, tag and color definitions, lint, change detection, and the merged `themes.json` output.
- `theme-legibility`: deterministic light/dark-background legibility verdicts computed from a theme's recorded colors.

### Modified Capabilities
None.

## Impact

- New `data/` directory (pinned source, facts, generated catalog), `scripts/` directory (fetch, repin, stamp, lint, detect-changes, validate, build), and `tagging/BRIEF.md`.
- New Node/TypeScript tooling with exact-pinned dev dependencies and a committed lockfile. No runtime dependencies for the future site.
- GitHub Actions workflow.
- New `LICENSE` and `NOTICE`. README gains attribution and refresh instructions.
