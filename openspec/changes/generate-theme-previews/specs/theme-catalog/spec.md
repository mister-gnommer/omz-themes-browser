## ADDED Requirements

### Requirement: Explicit light variant
Each generated catalog entry SHALL include a boolean `tags.light-variant` derived from the availability of a documented theme setting specifically for light backgrounds. This flag SHALL be independent of contrast verdicts, generated image availability and the fixed facts record vocabulary.

#### Scenario: Explicit setting
- **WHEN** building the catalog at the current pin
- **THEN** only `agnoster` and `blinks` have the flag set to true, both supporting `SOLARIZED_THEME=light`

#### Scenario: Readable without special configuration
- **WHEN** a theme passes light contrast checks but lacks a dedicated light setting
- **THEN** `light-friendly` is true and `light-variant` is false
