# theme-legibility Specification

## Purpose

Computes whether a theme's prompt text stays readable on a light and on a dark terminal background. The verdicts are derived deterministically from the theme's recorded colors, so users can filter for light-mode-friendly and dark-mode-friendly themes.

## Requirements

### Requirement: Fixed reference palette
Indices 0–15 SHALL resolve to the reference palette, GNOME Terminal's Tango scheme, chosen from the palette comparison (see design.md). The catalog SHALL record the palette name.

#### Scenario: Palette values
- **WHEN** indices 0–15 are resolved
- **THEN** they are `#2e3436 #cc0000 #4e9a06 #c4a000 #3465a4 #75507b #06989a #d3d7cf #555753 #ef2929 #8ae234 #fce94f #729fcf #ad7fa8 #34e2e2 #eeeeec` in order

#### Scenario: Palette recorded
- **WHEN** the catalog is built
- **THEN** it names the reference palette used for legibility verdicts

### Requirement: Extended color resolution
Indices 16–231 SHALL resolve through the standard 6×6×6 cube with channel levels 0, 95, 135, 175, 215 and 255. Indices 232–255 SHALL resolve to the grayscale ramp, with value 8 + 10·(index − 232).

#### Scenario: Cube color
- **WHEN** a color is index `208`
- **THEN** it resolves to `#ff8700`

### Requirement: Default color resolution
A `default` foreground or background SHALL resolve to the terminal's own colors for the mode being evaluated: `#000000` text on `#ffffff` for light mode, `#ffffff` text on `#000000` for dark mode.

#### Scenario: Default text on colored segment
- **WHEN** a pair has foreground `default` and background `4`
- **THEN** light mode evaluates `#000000` on `#3465a4` and dark mode evaluates `#ffffff` on `#3465a4`

### Requirement: Contrast threshold
A color pair SHALL be legible in a mode when the WCAG 2 contrast ratio between its resolved foreground and background is at least 3:1.

#### Scenario: Yellow on light terminal
- **WHEN** a pair is foreground `3` with background `default`, evaluated in light mode
- **THEN** the ratio is about 2.5:1 (`#c4a000` on `#ffffff`) and the pair is illegible

#### Scenario: Black and white
- **WHEN** a pair is foreground `0` on background `15`
- **THEN** the ratio is about 10.9:1 (`#2e3436` on `#eeeeec`) and the pair is legible

### Requirement: Light and dark verdicts
`light-friendly` SHALL be true if and only if every recorded color pair is legible in light mode. `dark-friendly` SHALL be true if and only if every pair is legible in dark mode. A theme with no recorded pairs SHALL be friendly in both modes.

#### Scenario: One illegible pair
- **WHEN** a theme has five legible pairs and one pair below threshold in light mode
- **THEN** `light-friendly` is false

#### Scenario: Uncolored theme
- **WHEN** a theme records no color pairs
- **THEN** `light-friendly` and `dark-friendly` are both true

#### Scenario: Pair order does not matter
- **WHEN** the same pairs are recorded in a different order
- **THEN** both verdicts are unchanged
