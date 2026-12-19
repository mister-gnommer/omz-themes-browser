# theme-browser Specification

## Purpose

A static web page where a person narrows the bundled Oh My Zsh themes down by what their prompt shows, using tri-state filters over the committed catalog, and gets what they need to try the theme they pick.

## Requirements

### Requirement: Catalog listing
The page SHALL load the committed catalog and list every theme in it, sorted by name without regard to case.

#### Scenario: All themes listed by default
- **WHEN** a visitor opens the page with no filters set
- **THEN** every catalog theme is listed, and the count reads "N of N themes", where N is the number of catalog entries

#### Scenario: Case-insensitive order
- **WHEN** the catalog contains `agnoster` and `Soliah`
- **THEN** `agnoster` is listed before `Soliah`

### Requirement: Catalog shape check
The page SHALL check the loaded catalog before using it. Every theme entry SHALL carry a name, a source URL, and a true/false value for every fact the page filters on. Facts in the catalog that the page does not filter on SHALL be ignored. When the catalog cannot be loaded, cannot be parsed, or fails the check, the page SHALL show an error message instead of the list.

#### Scenario: Catalog fails to load
- **WHEN** the catalog file is missing or is not valid JSON
- **THEN** the page shows an error message and no theme list

#### Scenario: Entry missing a fact
- **WHEN** a catalog entry has no value for a fact the page filters on
- **THEN** the page shows an error message and no theme list

#### Scenario: Extra fact in the catalog
- **WHEN** catalog entries carry a fact the page does not filter on
- **THEN** the page works normally and shows no filter for that fact

### Requirement: Tri-state fact filters
The page SHALL offer one filter for each of the 12 judged tags plus `nerd-font`, `light-friendly`, `dark-friendly` and `light-variant`. Each filter SHALL have exactly three states: must show, must not show, and don't care. Every filter starts at don't care.

#### Scenario: One filter per fact
- **WHEN** the page opens with no filter state in its URL
- **THEN** the picker offers 16 filters, each set to don't care, and the empty panel directs the visitor to the picker

#### Scenario: Variant availability
- **WHEN** light variant is Yes with no other constraints
- **THEN** only themes tagged `light-variant` appear regardless of `light-friendly`

### Requirement: Filter matching
A theme SHALL be listed only when it passes name search, favorites-only when enabled and every fact filter. A must-show filter matches a theme whose fact is true, a must-not-show filter matches a theme whose fact is false, and a don't-care filter matches every theme.

#### Scenario: Combining must show and must not show
- **WHEN** the visitor sets `two-line` to must show and `time` to must not show
- **THEN** exactly the themes with `two-line` true and `time` false are listed

#### Scenario: Readable on both backgrounds
- **WHEN** the visitor sets both `light-friendly` and `dark-friendly` to must show
- **THEN** only themes whose verdicts are true for both are listed

#### Scenario: Back to don't care
- **WHEN** the visitor sets a filter to must show and then removes its row
- **THEN** the listed themes are the same as before that filter was touched

### Requirement: Result count and reset
The page SHALL show the count as "N of M themes", where N is the number of matching themes and M the number in the catalog, and SHALL announce count changes to assistive technology without moving focus. The page SHALL offer a reset control that removes all rows, clears search and disables favorites-only. When no theme matches, the page SHALL say so and offer the reset control in place of the list.

#### Scenario: No matches
- **WHEN** the filters exclude every theme
- **THEN** the count reads "0 of M themes", a message says no theme matches, and the reset control is offered next to it

#### Scenario: Reset
- **WHEN** the visitor uses either reset control
- **THEN** stars and display choices remain intact, every filter returns to don't care, every theme is listed, and the URL carries no filter state

### Requirement: Filter state in the URL
The page SHALL keep the filter state in its URL query as `show=<facts>` and `hide=<facts>`, each a comma-separated list of fact names, and leave out filters at don't care. Changing a filter SHALL update the URL without adding a browser history entry. When the page opens, the filters SHALL be set from the URL, overriding any form state the browser restored. Unknown fact names and other query parameters SHALL be ignored, and a fact named in both `show` and `hide` SHALL be treated as don't care.

#### Scenario: Shared link
- **WHEN** a visitor opens the page with `?show=git-status&hide=time`
- **THEN** `git-status` is at must show, `time` is at must not show, and both rows appear with Yes and No respectively and the matching themes are listed

#### Scenario: Unknown fact in the URL
- **WHEN** the URL is `?show=git-status,sparkles&hide=two-line,two-line`
- **THEN** `sparkles` is ignored, `git-status` is at must show, and `two-line` is at must not show

#### Scenario: Conflicting entries
- **WHEN** the URL names the same fact in both `show` and `hide`
- **THEN** that filter is at don't care

#### Scenario: Clean URL
- **WHEN** every filter is at don't care
- **THEN** the URL carries no `show` or `hide` parameter

#### Scenario: Local choices
- **WHEN** a visitor adds a neutral row, searches, stars a theme or changes display options
- **THEN** none of these actions changes the URL and reloading restores only explicit Yes and No rows from it

### Requirement: Theme entry
Each listed theme SHALL show its name, a Details disclosure containing its true facts and the `.zshrc` line that selects it (`ZSH_THEME="<name>"`), a link to its source file at the pinned commit taken from the catalog, and a link to the Oh My Zsh wiki's themes page.

#### Scenario: Entry content
- **WHEN** `agnoster` is listed and Details is open
- **THEN** its entry shows `ZSH_THEME="agnoster"`, lists `nerd-font` among its true facts, links to the catalog's source URL for `agnoster`, and links to the wiki themes page

### Requirement: Wiki section links
The wiki link SHALL point at the theme's section using GitHub's heading-anchor rule: the name lowercased, with every character other than letters, digits, `-` and `_` removed. When several theme names give the same anchor, the first in the page's order SHALL get the plain anchor and later ones SHALL get `-1`, `-2` and so on. The wiki is not pinned to the catalog's commit, so reaching the section is best effort: the link SHALL always open the themes page.

#### Scenario: Plain name
- **WHEN** the theme is `Soliah`
- **THEN** the wiki link ends in `Themes#soliah`

#### Scenario: Names that collide
- **WHEN** the catalog contains both `wezm` and `wezm+`
- **THEN** `wezm` links to `#wezm` and `wezm+` links to `#wezm-1`

### Requirement: Filter explanations
Each filter SHALL have a human-readable label and a one-line description of what the fact means. The page SHALL state that a tag is true if the prompt ever shows it, including under a theme option or only in some situations. Next to the light and dark filters, it SHALL state that the verdicts assume the catalog's reference palette and contrast threshold.

#### Scenario: Palette assumption shown
- **WHEN** the catalog records palette `tango` and threshold `3`
- **THEN** the note next to the light and dark filters names the Tango palette and a 3:1 contrast ratio

### Requirement: Attribution
The page SHALL credit Oh My Zsh as the source of the theme data. It SHALL show the copyright line and license from the catalog, link to the pinned commit, and link to the project's `NOTICE` and `LICENSE` files, which ship with the site. The Oh My Zsh copyright SHALL be presented as Oh My Zsh's, separate from the site's own license, and the page SHALL state that it is not affiliated with Oh My Zsh. The page SHALL name the site's author, without a copyright notice.

#### Scenario: Footer credit
- **WHEN** a visitor views the page
- **THEN** the footer shows the Oh My Zsh copyright line, "MIT", a link to the pinned commit, and links to `NOTICE` and `LICENSE` that open those files from the site

#### Scenario: Credit is not read as authorship
- **WHEN** a visitor reads the footer
- **THEN** the copyright line is introduced as belonging to Oh My Zsh, and a separate statement says the browser is an independent project by its named author, not affiliated with Oh My Zsh, with its own MIT license and no copyright notice of its own

### Requirement: Keyboard and screen reader access
Every filter and control SHALL be operable with the keyboard alone, with a visible focus indicator. Each selected filter SHALL expose a labelled Yes/No group with an explicit instruction when unanswered and an accessible remove control. Filtered-out themes SHALL be hidden from assistive technology as well as visually. Error messages SHALL be announced when they appear.

#### Scenario: Keyboard only
- **WHEN** a visitor uses only the keyboard
- **THEN** they can reach every filter, change its state, and reset the filters, and focus stays on the page after a reset

#### Scenario: Removing a focused row
- **WHEN** a visitor removes a row with the keyboard
- **THEN** focus moves to another visible row or the picker control

### Requirement: Self-contained static site
The site SHALL ship all runtime code in its static files, require only a static file host and make no third-party requests while loading. It SHALL refer to its own files only by relative URLs, so it works when served from a subpath.

#### Scenario: Relative URLs only
- **WHEN** the built page and stylesheet are inspected
- **THEN** no script, stylesheet, image or font reference uses an absolute or protocol-relative URL

#### Scenario: No third-party requests
- **WHEN** the page loads
- **THEN** every request it makes goes to the site's own origin and links to GitHub are followed only when clicked

### Requirement: Site build
A build command SHALL produce the deployable site from the committed sources, the committed catalog, preview assets and the project's notice files, without network access. CI SHALL run the build, the site's unit tests and browser regression tests against the built site under a subpath.

#### Scenario: Build output
- **WHEN** the build command runs on a clean checkout after dependency installation
- **THEN** the output folder contains the page, its compiled code, its styles, and copies of `data/themes.json`, `NOTICE` and `LICENSE` identical to the originals

#### Scenario: Preview delivery
- **WHEN** the built site is served under a subpath
- **THEN** each catalog theme's default and applicable configured PNGs load from that subpath byte-for-byte identical to the committed files

#### Scenario: Browser regression checks
- **WHEN** CI tests the production build mounted below the origin root
- **THEN** CI verifies that the gallery loads its resources from that subpath
- **AND** choosing Yes for Time lists exactly the themes tagged `time`
- **AND** opening a preview displays the enlarged capture and pressing Escape dismisses it and returns focus to its trigger
- **AND** starring a theme with local storage available keeps it starred after reload

### Requirement: Filter picker and selected panel
The page SHALL place an expandable grouped picker above the gallery. Each chip SHALL toggle a single row in the selected panel and indicate membership visually and to assistive technology. Adding a row SHALL prompt for Yes or No with neither selected. Removing a row SHALL clear its constraint. Transfers SHALL animate in both directions when both ends are visible and motion is allowed.

#### Scenario: First selection
- **WHEN** a visitor opens the picker and adds Time
- **THEN** the chip remains marked in place, the empty panel instructions give way to a neutral Time row and the results and URL stay unchanged

#### Scenario: Removing a choice
- **WHEN** a visitor chooses No for Time and then uses its remove control or toggles its chip off
- **THEN** the time exclusion disappears from results and URL, the chip loses its mark and adding it again starts neutral

#### Scenario: Reduced motion
- **WHEN** the visitor prefers reduced motion
- **THEN** adding and removing filters updates both locations without travel animation

### Requirement: Responsive gallery
The selected panel SHALL stay beside the scrolling grid on desktop with all rows reachable. Narrow screens SHALL provide collapsible controls above a single column of tiles without horizontal page scrolling.

#### Scenario: Desktop layout
- **WHEN** a visitor scrolls through a multi-column gallery with all filters selected
- **THEN** the panel stays available and its last row remains reachable

#### Scenario: New row below the desktop sidebar viewport
- **WHEN** a visitor adds a filter whose row would fall below the visible part of the sidebar
- **THEN** the sidebar scrolls internally to reveal the row without moving the page or taking focus from the chip

#### Scenario: Selected panel offscreen on a phone
- **WHEN** a visitor adds a filter while the selected panel is offscreen
- **THEN** focus stays on the chip and a visible jump link lets the visitor reach the new row without choosing Yes or No

#### Scenario: Phone layout
- **WHEN** a visitor opens the page at 360 CSS pixels wide
- **THEN** the picker and panel can be collapsed without losing choices and the first result is reachable without passing through 16 rows

### Requirement: Name search and favorites
The page SHALL match a trimmed, case-insensitive substring of the theme name, allow starring and unstarring themes and offer a favorites-only view. Stars SHALL persist locally when storage works. Search and favorites-only SHALL start empty and off on page load.

#### Scenario: Combined constraints
- **WHEN** favorites-only is on, the search is " AGN " and light variant is Yes
- **THEN** only starred themes containing "agn" in their name and supporting a light variant appear, in catalog display order

#### Scenario: Saved choice
- **WHEN** a visitor stars a theme and reloads with storage available
- **THEN** its star remains selected and all themes matching the URL appear

#### Scenario: Favorites shared across tabs
- **WHEN** a visitor stars different themes in two open tabs sharing local storage
- **THEN** both tabs show both stars and retain them after reload
- **AND** removing one star updates both favorites-only views without changing the other star or either tab's search and filters

#### Scenario: Storage unavailable
- **WHEN** local storage is blocked
- **THEN** starring and favorites-only work for the current page and the visitor is informed that changes cannot persist

### Requirement: Terminal previews and site appearance
Tiles SHALL display the complete committed captures at their original proportions. Preview background SHALL default to Both, with dark above light, and allow Dark or Light alone. Site appearance SHALL switch independently between light and dark. Neither control SHALL affect matching.

#### Scenario: Independent controls
- **WHEN** a visitor chooses Light previews and dark site appearance
- **THEN** all listed tiles show only their light capture on a dark page with the same results and count

#### Scenario: Missing image
- **WHEN** one screenshot fails to load
- **THEN** that slot identifies the unavailable preview and the other previews and theme actions remain usable

### Requirement: Configured light preview
Exactly those themes tagged `light-variant` SHALL offer a per-tile choice between default and configured light captures when light is visible. The default SHALL initially be selected. The configured view SHALL identify its setting or show “Setting unavailable” when the setting cannot be read. This choice SHALL be independent of contrast verdicts.

#### Scenario: Compare a configured prompt
- **WHEN** a visitor switches agnoster to configured in Both
- **THEN** its light image changes and displays the setting SOLARIZED_THEME=light, while its dark image, other tiles and filters remain unchanged

#### Scenario: Missing setting metadata
- **WHEN** the manifest fails to load or lacks a setting for a tagged theme with an available configured image
- **THEN** the visitor can still switch between both light captures and the configured view shows “Setting unavailable”

### Requirement: Enlarged preview
Visitors SHALL be able to open each available capture in an enlarged view identified by theme and mode, inspect the entire image including right prompts, and dismiss it by close control or Escape.

#### Scenario: Close after inspection
- **WHEN** a visitor opens the configured light image and presses Escape
- **THEN** the same variant remains selected and focus returns to its preview trigger

#### Scenario: Preview tile hidden by another tab
- **WHEN** another tab removes the previewed theme from Favorites only and the visitor closes the dialog
- **THEN** focus moves to the first remaining visible star or the results heading if no theme remains

### Requirement: Copy theme configuration
Each tile SHALL offer a single action to copy its exact theme selection line and announce the outcome. A failed or unsupported copy SHALL expose selectable text.

#### Scenario: Successful copy
- **WHEN** copying agnoster succeeds even with its configured preview selected
- **THEN** the clipboard contains only `ZSH_THEME="agnoster"` and success is announced

#### Scenario: Permission denied
- **WHEN** the browser refuses clipboard access
- **THEN** the visitor sees the line ready for manual copying with an explanation
