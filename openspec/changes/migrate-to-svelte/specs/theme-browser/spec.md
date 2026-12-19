# Spec Delta

## MODIFIED Requirements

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
