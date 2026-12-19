# Tasks

## 1. Establish the Playwright baseline on the current site

- [x] 1.1 Pin Playwright Test, add a strict TypeScript browser suite separate from Node discovery, and document Chromium setup and `npm run test:e2e`. Verify the current production build works at a nested mount, root requests fail and all loaded resources stay within the mount.
- [x] 1.2 Test catalog order, errors, attribution and stable wiki anchors. Verify neutral rows, combined Yes/No, search, counts, reset, keyboard focus and URL restoration, conflicts, history length and unrelated parameters and fragments on the current build.
- [x] 1.3 Exercise transfers in both directions, hidden arrival until completion, rapid changes, scroll and resize, reduced motion, desktop sidebar reachability and phone jump and collapse. Verify the current build passes without fixed sleeps.
- [x] 1.4 Verify favorites persistence after reload, two-tab edits with independent searches and filters, storage failures and focus recovery after remote removal. Open a wide preview, toggle Full size and Fit, reach the right edge at full size, then close at full size and verify it reopens fitted.
- [x] 1.5 Verify independent appearance and preview modes, equal tile heights and image proportions, retained Details and configured variants, missing images and manifest, exact copy and manual fallback. Resolve overlapping copy attempts on one tile out of order and verify only the latest attempt controls feedback and text selection.
- [x] 1.6 Add Chromium provisioning and the suite after the production build in CI. Run the documented sequence locally and save the design's reference captures in ignored tmp/ before changing the site.

## 2. Switch the production build

- [x] 2.1 Pin Svelte 5, Vite, the Svelte plugin and svelte-check with a compatible lockfile. Extend strict type checking to components and verify clean installation and `npm run typecheck`.
- [x] 2.2 Use Vite in the isolated build wrapper and await it in callers. Retain the static file allowlist and fix document-relative resource loading. Update README and verify `site:build` and `site:serve` work with the current UI.
- [x] 2.3 Adapt build and static-file tests to validate actual emitted asset references, hidden styling and byte-identical catalog, previews, manifest and notices. Run Node and browser tests against the bundled site before replacing rendering.

## 3. Replace imperative rendering

- [x] 3.1 Mount the typed gallery with existing CSS, data validation, footer, keyed tiles and derived results. Verify listing, errors, links, search, count announcements and reset with the baseline tests.
- [x] 3.2 Port picker and panel membership, modes, URL synchronization and keyboard handling. Verify filter unit tests and browser cases including reload and focus after removal.
- [x] 3.3 Integrate measured transfers and responsive controls with lifecycle cleanup. Pass the transfer and mobile tests from 1.3.
- [x] 3.4 Connect reactive favorites to existing storage helpers. Verify legacy data and failure paths with Node tests and shared-tab behavior with Playwright.
- [x] 3.5 Port appearance, lazy captures, variants, Details, native dialog and clipboard feedback. Verify cases from 1.4 and 1.5 including stale copy results and hidden opener focus.
- [x] 3.6 Remove superseded DOM helpers and renderers. Confirm a single mount and run strict type checking and Node tests.

## 4. Verify migration parity

- [x] 4.1 Run the clean CI check sequence, verify the site build works offline after installation and run the unchanged browser suite against the final nested production output.
- [x] 4.2 Repeat the reference captures in the same environment, compare with 1.6 and resolve layout or appearance regressions. Confirm no generated catalog or preview changes in the diff.
