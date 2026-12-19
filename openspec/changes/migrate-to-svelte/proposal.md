# Proposal

## Why

The gallery manually synchronizes filter rows, tiles, focus and browser state across multiple render functions. The merged redesign gives us a stable reference for replacing this coordination with typed Svelte components while protecting the interactions that took several iterations to get right.

## What Changes

- Establish permanent Playwright tests against the current production build before replacing the UI. Run the same tests against the migrated build and in CI.
- Move the whole gallery to Svelte 5 and Vite in one PR. Keep strict TypeScript, the tested domain modules, existing styles, URLs and saved favorites.
- Allow framework code bundled into the site. Keep the offline build and deploy by copying the contents of `dist/` to any static directory, including a GitHub Pages project path.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `theme-browser` — permit bundled runtime code, preserve self-contained static delivery and require browser checks of the built site in CI.

## Impact

Changes the site entry point and rendering code, build wrapper, build tests, type checking, npm dependencies and lockfile, CI and README. Adds a browser installation step for end-to-end testing only. Leaves the catalog, preview generator, captures, Node test runner and hosting setup intact.
