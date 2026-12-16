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
The page SHALL offer one filter for each fact it knows: the 12 judged tags, `nerd-font`, `light-friendly` and `dark-friendly`. Each filter SHALL have exactly three states: must show, must not show, and don't care. Every filter starts at don't care.

#### Scenario: One filter per fact
- **WHEN** the page opens with no filter state in its URL
- **THEN** it shows 15 filters, each set to don't care

### Requirement: Filter matching
A theme SHALL be listed only when every filter matches it: a must-show filter matches a theme whose fact is true, a must-not-show filter matches a theme whose fact is false, and a don't-care filter matches every theme.

#### Scenario: Combining must show and must not show
- **WHEN** the visitor sets `two-line` to must show and `time` to must not show
- **THEN** exactly the themes with `two-line` true and `time` false are listed

#### Scenario: Readable on both backgrounds
- **WHEN** the visitor sets both `light-friendly` and `dark-friendly` to must show
- **THEN** only themes whose verdicts are true for both are listed

#### Scenario: Back to don't care
- **WHEN** the visitor sets a filter to must show and then back to don't care
- **THEN** the listed themes are the same as before that filter was touched

### Requirement: Result count and reset
The page SHALL show the count as "N of M themes", where N is the number of matching themes and M the number in the catalog, and SHALL announce count changes to assistive technology without moving focus. The page SHALL offer a reset control that returns every filter to don't care. When no theme matches, the page SHALL say so and offer the reset control in place of the list.

#### Scenario: No matches
- **WHEN** the filters exclude every theme
- **THEN** the count reads "0 of M themes", a message says no theme matches, and the reset control is offered next to it

#### Scenario: Reset
- **WHEN** the visitor uses the reset control
- **THEN** every filter returns to don't care, every theme is listed, and the URL carries no filter state

### Requirement: Filter state in the URL
The page SHALL keep the filter state in its URL query as `show=<facts>` and `hide=<facts>`, each a comma-separated list of fact names, and leave out filters at don't care. Changing a filter SHALL update the URL without adding a browser history entry. When the page opens, the filters SHALL be set from the URL, overriding any form state the browser restored. Unknown fact names and other query parameters SHALL be ignored, and a fact named in both `show` and `hide` SHALL be treated as don't care.

#### Scenario: Shared link
- **WHEN** a visitor opens the page with `?show=git-status&hide=time`
- **THEN** `git-status` is at must show, `time` is at must not show, and the matching themes are listed

#### Scenario: Unknown fact in the URL
- **WHEN** the URL is `?show=git-status,sparkles&hide=two-line,two-line`
- **THEN** `sparkles` is ignored, `git-status` is at must show, and `two-line` is at must not show

#### Scenario: Conflicting entries
- **WHEN** the URL names the same fact in both `show` and `hide`
- **THEN** that filter is at don't care

#### Scenario: Clean URL
- **WHEN** every filter is at don't care
- **THEN** the URL carries no `show` or `hide` parameter

### Requirement: Theme entry
Each listed theme SHALL show its name, the facts that are true for it, the `.zshrc` line that selects it (`ZSH_THEME="<name>"`), a link to its source file at the pinned commit taken from the catalog, and a link to the Oh My Zsh wiki's themes page.

#### Scenario: Entry content
- **WHEN** `agnoster` is listed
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
Every filter and control SHALL be operable with the keyboard alone, with a visible focus indicator. Each filter's three states SHALL be exposed to assistive technology as one labelled choice. Filtered-out themes SHALL be hidden from assistive technology as well as visually. Error messages SHALL be announced when they appear.

#### Scenario: Keyboard only
- **WHEN** a visitor uses only the keyboard
- **THEN** they can reach every filter, change its state, and reset the filters, and focus stays on the page after a reset

### Requirement: Self-contained static site
The site SHALL be static files with no runtime dependencies and no requests to third parties while loading. It SHALL refer to its own files only by relative URLs, so it works when served from a subpath.

#### Scenario: Relative URLs only
- **WHEN** the built page and stylesheet are inspected
- **THEN** no script, stylesheet, image or font reference uses an absolute or protocol-relative URL

#### Scenario: No third-party requests
- **WHEN** the page loads
- **THEN** every request it makes goes to the site's own origin; links to GitHub are followed only when clicked

### Requirement: Site build
A build command SHALL produce the deployable site from the committed sources, the committed catalog and the project's notice files, without network access. CI SHALL run the build and the site's tests.

#### Scenario: Build output
- **WHEN** the build command runs on a clean checkout
- **THEN** the output folder contains the page, its compiled code, its styles, and copies of `data/themes.json`, `NOTICE` and `LICENSE` identical to the originals
