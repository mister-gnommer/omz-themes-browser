# Design

## Context

The current site compiles individual TypeScript modules and serves them beside the catalog. Node tests cover data and matching well, but cannot observe transfer timing, native focus or storage events across tabs. See proposal.md for the motivation.

## Goals / Non-Goals

Preserve the accepted theme-browser behavior, accessible names, responsive layout and CSS while reducing manual DOM updates. Keep the existing build and serve commands. Exclude new features, restyling, SvelteKit, routing, a state library, deployment automation and changes to data generation.

## Decisions

### Establish the reference first

Run Playwright Test against the current production output before touching rendering or bundling. Serve the built directory only at a nested prefix using the existing static server with a test mount. Reject root fallbacks. Use role and label locators, isolated contexts and two pages in one context for storage tests. Observe animation progress and completion directly, avoiding fixed sleeps. Use controlled failures for catalog, manifest, images, storage and clipboard.

Keep Chromium as the required local and CI browser to limit setup. Keep behavioral and layout assertions permanent. For migration parity, capture matching screenshots under ignored `tmp/` before and after with the same Chromium, fonts, viewport, color preference and loaded images. Compare representative short and multiline tiles, open controls and enlarged previews at 360, 1366 and 1800 CSS pixels across both appearances. Investigate and resolve differences. This avoids maintaining platform-specific image fixtures in CI.

### Give each piece of state one owner

Mount a single Svelte 5 app. Separate picker and selected panel, gallery controls, theme tiles and the native preview dialog by responsibility. A partial migration would leave two renderers coordinating focus and visibility. Keep global CSS and the existing semantic elements.

Reuse catalog, facts, matching, query, favorites, links and view helpers with their Node tests. App state owns selections, search, stars and display options. Keep neutral membership independent of filter modes. Use reactive collections or replace values on update, adapting the mutable panel helper as needed so closures cannot bypass reactivity. Derive visibility and count together. Compute wiki anchors in full catalog order and key tiles by name. Hide unmatched tiles to preserve Details and variant state at the cost of retaining their DOM. Keep images lazy.

Keep browser effects narrow. Initialize filters from the URL before writing it and replace history only for query changes. Retain the storage keys, legacy reads, per-theme writes and page-local fallback. Clean up listeners on teardown. After updates, restore focus using the visible results, including when a second tab removes the dialog opener.

### Keep the transfer geometry

A chip stays in the picker while its row appears elsewhere, so a simple enter transition cannot represent the trip. Keep the measured Web Animation in a small helper. Reserve the incoming row invisibly and inertly before first paint, measure after DOM updates and reveal on completion. Retarget on scroll or resize. Cancellation must settle only the current transfer and leave no duplicate or stuck row. Skip travel for reduced motion or clipped endpoints and preserve sidebar scroll and phone jump behavior.

### Build a portable directory

Use Vite with the Svelte plugin, `site/` as root and a relative base. Keep a thin asynchronous build wrapper accepting an isolated output directory. Copy only `themes.json`, `previews/`, `NOTICE` and `LICENSE` from their existing sources alongside compiled output. Publishing the entire data directory would expose unrelated inputs. Resolve dynamic URLs against the document because hashed bundles may live in a subdirectory. Continue serving built output via `site:serve`.

Check scripts, browser tests and components with strict TypeScript and svelte-check. Pin compatible versions exactly and update the lockfile. Install Chromium separately for browser tests. Build and hosting require no browser download.

## Risks / Trade-offs

- Hashed assets invalidate tests assuming fixed filenames → inspect emitted HTML and CSS references and verify real requests stay under the mount.
- Reactive updates can destroy local state or steal focus → exercise filtering, rapid cancellation and cross-tab removal in the same suite before and after.
- A bundled framework adds bytes and tooling → confine it to the UI and keep the offline build independently runnable after dependency installation.

## Migration Plan

1. Run the baseline suite and capture reference images on the merged gallery.
2. Replace build and rendering in one PR, removing superseded DOM code. Run the same suite, compare captures and validate the clean build.
3. Publish through the existing static workflow when desired. Roll back by restoring the previous complete output. URLs and storage need no conversion.
