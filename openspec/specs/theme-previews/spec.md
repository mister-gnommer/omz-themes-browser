# theme-previews Specification

## Purpose

Provide comparable screenshots of real interactive sessions for every bundled theme at the catalog's pinned revision.

## Requirements

### Requirement: Isolated terminal capture
The generator SHALL capture an interactive Zsh terminal on a virtual display in a container, using verified sources at the accepted catalog pin, synthetic user data and only required plugins. Capture SHALL run without network access, host credentials or personal shell settings.

#### Scenario: Dependency required
- **WHEN** capturing `emotty`
- **THEN** the pinned emoji and emotty plugins load and the prompt appears without dependency errors

#### Scenario: Unverified source
- **WHEN** a repin is pending or a required source hash mismatches
- **THEN** generation fails before executing the source or replacing previews

### Requirement: Comparable session
Each image SHALL show the same session from home, running `ls`, `cd projects/atlas` and `false` in order, then waiting at an empty fourth prompt. User, host, clock, history and working tree SHALL be controlled across captures.

#### Scenario: Frozen wall clock
- **WHEN** a session reads the time through a Zsh prompt escape and an external command at different real times across captures
- **THEN** both report the same fixed UTC instant in every mode while capture timeouts continue to advance

#### Scenario: Home listing
- **WHEN** the first command finishes
- **THEN** one line lists directories Documents, Downloads and projects in a distinct color from regular files notes.txt and todo.md

#### Scenario: Git and failure states
- **WHEN** the session finishes
- **THEN** the third prompt reflects a successful directory change into a dirty Git repository on main and the fourth reflects exit status 1 there, preserving theme-specific multiline output and right prompts as rendered

### Requirement: Screenshot presentation
Screenshots SHALL be lossless 2x PNGs of an 80-column terminal with JetBrains Mono Nerd Font Regular at 16 logical pixels, ligatures off, Tango colors matching the legibility reference, a steady block cursor, no window chrome and 16 logical pixels of padding on each side. Height SHALL fit the session.

#### Scenario: Multiline session
- **WHEN** prompts occupy multiple lines
- **THEN** the image includes the first prompt through the final cursor with 32 physical pixels of padding and no unused terminal rows below it

### Requirement: Committed preview set
The repository SHALL contain `data/previews/<theme>/dark.png` and `light.png` with default theme settings for each catalog entry. Exactly those with `light-variant` true SHALL also have `light-variant.png` using the recorded setting on the same light terminal. Committed metadata SHALL identify the setting and generation inputs.

#### Scenario: Current pin
- **WHEN** generating the 142-theme catalog with two variants
- **THEN** there are 286 PNGs, including separate configured light captures for agnoster and blinks, and none for the random launcher

### Requirement: Incremental regeneration
The default command SHALL regenerate only themes with missing, damaged or stale assets and remove obsolete managed previews. It SHALL support forcing one named theme or all themes. A failed capture SHALL exit nonzero, identify the theme and preserve its previous valid images and metadata.

#### Scenario: Unchanged inputs
- **WHEN** all previews are current
- **THEN** default generation leaves files untouched and starts no terminal

#### Scenario: Changed inputs
- **WHEN** one theme changes or a shared rendering input changes
- **THEN** the former invalidates that theme and the latter invalidates all themes using that input

#### Scenario: Forced selection
- **WHEN** a contributor requests one theme
- **THEN** all its modes are regenerated without touching other themes, or an unknown name fails without writing

#### Scenario: Full refresh
- **WHEN** a contributor forces all themes
- **THEN** every required screenshot is captured again

#### Scenario: Failed session
- **WHEN** a prompt times out or the session is clipped
- **THEN** generation reports the affected theme and mode and leaves that theme's previous set intact

### Requirement: Preview verification
CI SHALL verify the committed preview set without starting a container or modifying files.

#### Scenario: Stale or incomplete set
- **WHEN** metadata disagrees with inputs, a PNG fails its recorded hash or expected and actual assets differ
- **THEN** verification fails and identifies affected files or themes
