# Design

## Context

The static TypeScript page in `site/src/main.ts` reads 15 always-present radio groups. The catalog already carries a sixteenth fact, and the preview manifest maps exact theme names to settings and files. The site build currently omits those assets.

## Goals / Non-Goals

Keep the existing catalog validation, matching, links, attribution and offline build. Keep all interactions usable with no animation or persistent storage. Exclude capture changes, hosting, accounts, a comparison workspace and new dependencies.

## Decisions

### Select first, answer second

Reuse the existing filter modes and URL helpers. Track panel membership separately in insertion order. A fourth matching mode would duplicate the meaning of `any`.

| Panel | Mode | URL | Effect |
| --- | --- | --- | --- |
| Absent | any | omitted | none |
| Choose Yes or No | any | omitted | none |
| Yes | show | show | require true |
| No | hide | hide | require false |

Initialize rows from parsed non-neutral facts in display order. Use labelled radio pairs, an unanswered hint and a named remove button. Removing clears the mode. Reuse the current URL replacement logic for fact changes and reset, preserving unrelated parameters and fragments. Search and favorites-only are local to the page. Both reset actions clear all rows and search, disable favorites-only and focus the results heading. Keep stars and display choices.

### Layout and motion

Center “OMZ themes gallery” above a full-width “Choose your filters” disclosure. Start it closed. Group pressed-state chip buttons using the existing fact metadata, keeping descriptions, tag caveat and palette note available. Mark membership with a check. Use a sticky, height-limited, scrollable sidebar alongside results. On phones use a collapsible panel above results that opens on addition. Keep count, reset, search and favorites-only accessible with the picker closed.

Keep chip focus for multiple selections and announce additions. On desktop, scroll only the sidebar to reveal the new row before measuring animation endpoints. On phones, keep a “Jump to selected filters” link visible in the picker when the panel is offscreen. Activating it reveals and focuses the new row without selecting an answer.

On removal, focus a visible neighboring row or the picker toggle immediately. On addition, reserve space for the row and animate an inert, assistive-technology-hidden label copy to it. Reveal the row on arrival or cancellation if it still exists. Only an explicit jump to an arriving row waits for that reveal before moving focus. Skip travel when either endpoint is hidden or offscreen, or motion is reduced. Remove copies on completion or cancellation.

Use warm neutral surfaces, subtle borders, rounded corners, a single accent and monospace names. Target two columns on typical desktops, three on wide screens and one on phones. Use available width to avoid cramped tiles. Start site colors from the system preference and allow a page-local override. Keep the separate Preview background control at Both initially.

### Deliver and inspect captures

Copy `data/previews/` into the output as `previews/`. Serve PNGs as image/png. Resolve paths relative to the compiled module, encoding each case-sensitive name as one segment. Use the catalog’s `light-variant` flag to offer `light-variant.png`. Read only the setting label from the manifest. If the manifest or setting is unavailable, show “Setting unavailable” and keep both light captures selectable.

Build tiles once in full catalog order to preserve wiki anchors. Update visibility in place. Use lazy images with reserved space and proportional fit to avoid cropping variable-height sessions. Only assign sources for requested modes. Swap the light slot in place and retain that tile's choice when temporarily hidden. Use one labelled native dialog with a viewport fit and scrollable full-size option for fine detail. Restore trigger focus on close unless the tile has disappeared, in which case focus the first visible star or the results heading.

### Local actions

Combine the existing predicate with trimmed name matching and membership of a favorites set. Store a separate choice per exact theme name so tabs cannot overwrite unrelated stars. Use the original saved list only for names without an explicit choice. Refresh stars and results on storage changes without sharing search or filter state. Ignore malformed data and stale names. Catch read and write failures and report session-only behavior. When unstarring hides the focused tile, move focus to a remaining star or the results heading.

Keep Source, Wiki and Copy directly available. Use a native Details disclosure for true facts and the existing setup line. Copy that line alone, independently of preview settings. Announce success or reveal the selectable line with failure guidance.

## Risks / Trade-offs

- Hundreds of images can stall first paint → defer offscreen loads, reserve space and check network behavior with the full catalog.
- Neutral rows disappear on reload → label them as awaiting a choice and explain that links share only answered facts.
- Thumbnails can make right prompts hard to read → keep both edges visible and offer enlargement for each mode.

## Migration Plan

Rebuild and replace the static output together. Existing fact links carry over. Roll back by restoring the previous build, which ignores the per-theme favorite keys.

## Manual verification

- Compare short and multiline tiles on a phone and desktop. The screenshots should dominate, with labels and actions easy to distinguish on both site palettes.
- Add and remove a visible chip. Its travel should make the destination easy to follow without distracting from the next choice.
