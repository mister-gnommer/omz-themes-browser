# Proposal

## Why

Themes with identical tags can look very different. Original, comparable screenshots let visitors judge the prompts without relying on permission to redistribute wiki images.

## What Changes

- Capture a real four-prompt Zsh session per theme in a container on a virtual display. Save dark and light defaults plus a configured light screenshot where supported (286 PNGs at the current pin).
- Commit previews and their generation metadata. Regenerate stale assets, a named theme or everything locally.
- Expose a `light-variant` catalog flag for a future filter and retain the exact setting with each variant. Keep contrast verdicts unchanged.

## Capabilities

### New Capabilities

- `theme-previews` covers the session, capture, asset set and regeneration.

### Modified Capabilities

- `theme-catalog` gains a derived flag for explicit light variants.

## Impact

Adds local tooling, pinned rendering dependencies and assets under `data/previews/`. CI checks freshness without running a terminal. The site continues to build offline. Preview display, filter controls, copying images into the site and GitHub Pages deployment follow separately.
