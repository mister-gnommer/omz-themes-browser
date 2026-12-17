# Proposal

## Why

The browser lists facts about each prompt, but visitors still have to leave the page to see it. The committed terminal captures let visitors compare themes on both backgrounds while keeping their chosen filters in view.

## What Changes

- Replace the wall of controls with a grouped picker and a sticky panel for selected filters. Animate additions and removals, respecting reduced motion. Adding a filter asks for Yes or No before changing results.
- Add the existing light variant fact to the filters. Preserve shared links and combine fact choices with name search and locally saved favorites.
- Show a responsive gallery with dark above light by default. Allow either background alone, independent site appearance, configured light previews where supported and enlargement of any preview.
- Keep source and wiki links, move facts and setup into Details and offer one-click copying with a manual fallback.
- Ship previews with the offline build and keep the gallery keyboard accessible on desktop and mobile.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `theme-browser` — Define the gallery, filter selection and matching, local preferences, setup actions and static preview delivery.

## Impact

Changes affect `site/`, the site builder and local server in `scripts/lib/`, their tests and README. The deployable directory grows by the committed preview set. No generator, catalog format, runtime dependency or deployment changes.
