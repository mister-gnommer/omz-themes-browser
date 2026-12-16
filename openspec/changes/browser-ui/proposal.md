# Proposal

## Why

`data/themes.json` now describes all 142 bundled Oh My Zsh themes, but nothing lets a person use it. The goal of the project is a web page where you narrow the themes down by what the prompt shows, then pick one.

## What Changes

- Add a static, dependency-free web page that loads the committed catalog and lists the themes.
- Every catalog fact gets a tri-state filter: must show, must not show, don't care (the default). That covers the 12 judged tags, `nerd-font`, `light-friendly` and `dark-friendly`. Filters combine with AND, so requiring both `light-friendly` and `dark-friendly` returns themes that are readable on both.
- A result count and an empty state with a reset, so the user never stares at a blank list.
- The filter state lives in the URL, so a filtered view can be bookmarked or shared.
- Each theme shows its name, the facts that are true for it, the `ZSH_THEME="…"` line to paste into `.zshrc`, a link to its source at the pinned commit, and a link to its section of the Oh My Zsh wiki, which has screenshots.
- Each filter has a short explanation. The page states the two assumptions behind the data: a tag is true if the prompt ever shows it, and light and dark verdicts assume the Tango palette.
- A footer credits Oh My Zsh, with its copyright line, license and the pinned commit. The site ships the project's `NOTICE` and `LICENSE` and links to them, and it says it is not affiliated with Oh My Zsh. It names the site's author, without a copyright notice.
- A build script produces a deployable `dist/` folder. A local serve script previews it. CI builds the site and runs its tests.

Out of scope: screenshots or rendered prompt previews (a possible later change), deploying or publishing the site, third-party themes, search by name, sorting other than by name, and changes to the catalog or its facts.

## Capabilities

### New Capabilities
- `theme-browser`: the web page that loads the catalog, filters themes with tri-state per-fact filters, shows the results, and keeps the filter state in the URL.

### Modified Capabilities
None. The page consumes the catalog format defined by `theme-catalog` as it is.

## Impact

- New `site/` directory: the page, its styles, and TypeScript sources compiled for the browser.
- New scripts in `package.json` to build and serve the site, a TypeScript config for the browser code, and an extended test glob. No new runtime or dev dependencies.
- `dist/` stays gitignored. The CI workflow gains a site build step.
- README gains a section on browsing locally.
