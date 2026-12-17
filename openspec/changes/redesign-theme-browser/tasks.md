# Tasks

## 1. Static preview delivery

- [ ] 1.1 Copy the preview tree in the offline site build and serve PNGs as image/png. Extend build and server tests to check the manifest, byte equality for all expected captures and MIME type.
- [ ] 1.2 Add relative preview URL and setting lookup to the site view data. Test case, punctuation, absent metadata and variant eligibility against the catalog.

## 2. Picker and panel

- [ ] 2.1 Register light-variant, update the facts test and test catalog validation for all 16 booleans. Verify the variant filter is independent of contrast.
- [ ] 2.2 Separate panel membership from matching. Test neutral addition, Yes/No transitions, removal, re-addition, reset and URL restoration including conflicts, unknowns and unrelated parameters.
- [ ] 2.3 Implement the heading, grouped disclosure, selected chips, empty instructions, accessible rows and live count. Check keyboard focus, fact explanations, palette note and shared links in the browser.
- [ ] 2.4 Style the sticky sidebar and collapsible phone panel. Animate visible transfers both ways. Check all 16 rows are reachable, reduced motion skips travel and rapid toggles leave no duplicate controls. Verify a new row scrolls into view inside a full desktop sidebar without page movement. On phones, check the visible jump link reaches the offscreen row without answering it. Confirm chip focus stays put until navigation.
- [ ] 2.5 Document the picker and shared URL scope in README and verify the example opens with the expected rows selected.

## 3. Gallery and setup

- [ ] 3.1 Build the responsive tile grid, independent site appearance switch and Dark/Both/Light selector. Verify default stacking, lazy loading, whole images and isolated load failures in the browser.
- [ ] 3.2 Implement per-theme light switching and setting labels. Check agnoster and blinks, a non-variant theme and switching backgrounds without losing a selection. Test a failed manifest request and a missing setting. Both light captures must remain selectable with “Setting unavailable” on the configured view.
- [ ] 3.3 Add the labelled enlargement dialog. Verify full image access, keyboard operation, Escape, Close and focus return for each mode.
- [ ] 3.4 Keep Source, Wiki and true facts in the tile with setup in Details. Add Copy and test the exact line, success feedback and selectable fallback on denial. Check wiki collisions after filtering.
- [ ] 3.5 Replace README's obsolete preview status with gallery and setup instructions and verify the documented steps against the built site.

## 4. Search and favorites

- [ ] 4.1 Add name search, stars and favorites-only. Test combined matching, ordering, count and both resets including preservation of display choices and saved stars.
- [ ] 4.2 Persist favorite names locally. Test reload, malformed and stale entries, blocked storage and write failure. Check the warning and focus after unstarring the final visible match.
- [ ] 4.3 Document local state and reset behavior in README and check that reloading a shared link reproduces only answered fact filters.

## 5. Integration checks

- [ ] 5.1 Run npm test, npm run typecheck and npm run site:build. Require all three to pass.
- [ ] 5.2 Serve the build under a subpath. Check 360px, desktop and wide layouts for overflow, keyboard access, accessible control names, hidden results, attribution, error announcements and same-origin resource requests. Capture screenshots for visual review.
