# Tasks

## 1. Site tooling

- [x] 1.1 Set up the TypeScript configs and scripts. Verify `npm run typecheck` and `npm test` pass with a placeholder `site/src/main.ts`, and that `typecheck` writes nothing to `dist/`.
  - Add a standalone `site/tsconfig.json` with the settings listed in design.md.
  - Add `site/src/**/*.test.ts` to the root `tsconfig.json` includes.
  - Set `typecheck` to `tsc && tsc -p site --noEmit`.
  - Set `test` to the two globs `"scripts/**/*.test.ts" "site/**/*.test.ts"`.

## 2. Page logic

- [x] 2.1 Implement `site/src/facts.ts`: label, one-line description and group for each of the 15 facts, in display order. Verify with a parity test that reads `data/themes.json` and asserts the table equals every entry's `tags` keys.
- [x] 2.2 Implement `site/src/catalog.ts`: the site's `Catalog` type and a check that returns the catalog sorted case-insensitively, or an error message. Verify with unit tests:
  - the real `data/themes.json` passes
  - `agnoster` sorts before `Soliah`
  - an entry missing a table fact fails
  - a non-boolean fact value fails
  - a missing `themes` array fails
  - an extra fact is ignored
- [x] 2.3 Implement `site/src/filters.ts`: the filter state, matching, and URL parsing and serializing (`show=` and `hide=`). Verify with unit tests:
  - all don't care matches everything
  - show plus hide combined with AND
  - light-friendly and dark-friendly both required
  - an empty state serializes to no `show` or `hide` parameter, and other parameters are kept
  - unknown facts are ignored
  - duplicates and repeated parameters are merged
  - a fact in both `show` and `hide` counts as don't care
  - serializing always uses the same order
  - a parse-then-serialize round trip
- [x] 2.4 Implement `site/src/links.ts`: wiki anchors with collision suffixes, and the `ZSH_THEME="<name>"` line. Verify with unit tests for `agnoster`, `Soliah` (`#soliah`), and the `wezm` / `wezm+` pair (`#wezm` / `#wezm-1`).
- [x] 2.5 Implement `site/src/view.ts`. Verify with unit tests for each output, including the zero-match count and the `agnoster` entry, whose true facts include `nerd-font`. It covers:
  - the count text ("N of M themes")
  - each entry's view-model: true-fact labels, source and wiki links, the `.zshrc` line
  - the palette note (`tango` and `3` become "Tango" and "3:1")
  - the footer content: copyright, license, commit link, `NOTICE` and `LICENSE` links

## 3. Page

- [x] 3.1 Add `site/index.html` and `site/style.css`. Verify with a test that reads both files and finds no absolute or protocol-relative URL in any `src`, stylesheet `href` or CSS `url()`, and that the stylesheet contains the `[hidden]` rule. They need:
  - only relative URLs, and system fonts
  - `prefers-color-scheme` support and a visible `:focus-visible` outline
  - `[hidden] { display: none !important; }`
  - a sidebar layout that stacks on narrow screens
  - an `aria-live="polite"` count, a results heading with `tabindex="-1"`, and a form with `autocomplete="off"`
- [x] 3.2 Implement `site/src/main.ts` as glue over the pure modules. Verify `npm run typecheck` passes and the file contains no logic that `view.ts` or `filters.ts` should own. It must:
  - fetch `new URL("themes.json", import.meta.url)`, run the catalog check, and show a `role="alert"` error on failure
  - render every entry once, and one fieldset per fact with Show/Any/Hide radios named `f-<fact>`, grouped as in design.md and with descriptions
  - show the "true if ever shown" note and the palette note
  - set every radio from the URL on load
  - on each change, toggle `hidden`, update the count, show or hide the empty state, and write the URL with `replaceState`
  - on reset, return every filter to don't care and move focus to the results heading
  - render the footer

## 4. Build and serve

- [x] 4.1 Implement `scripts/site-build.ts` (`npm run site:build`, always into `dist/`). The build function takes the output folder. It empties the folder, runs `tsc -p site`, and copies `site/index.html`, `site/style.css`, `data/themes.json`, `NOTICE` and `LICENSE`. Verify with a test that builds into a temp dir and checks:
  - `index.html`, `main.js` and `style.css` exist
  - every emitted relative import ends in `.js`
  - `themes.json`, `NOTICE` and `LICENSE` are byte-identical to their originals
- [x] 4.2 Implement `scripts/site-serve.ts` (`npm run site:serve`): a `node:http` static server for `dist/` on `127.0.0.1`, on `PORT` or 8080, that prints its URL and sends correct MIME types. Verify:
  - unit tests of its path-resolution function: `/` maps to `index.html`, a nested file resolves, and `..` or `%2e%2e` traversal is refused
  - one command that starts the server in the background and fetches `/`, `/main.js`, `/themes.json` and `/NOTICE` with status 200. Run it outside the sandbox if the sandbox blocks the local port.

## 5. CI and docs

- [ ] 5.1 Add `npm run site:build` to `.github/workflows/ci.yml` after `test`. Verify the workflow YAML parses and the step runs locally.
- [ ] 5.2 Add a "Browse locally" section to `README.md`. Leave the existing TODO section untouched. Verify by running the documented commands as written. The section covers:
  - `site:build` and `site:serve`
  - that `site:build` is separate from the catalog `build`
  - that opening the file from disk doesn't work

## 6. Integration

- [ ] 6.1 Run `npm run fetch` (needs network), then `typecheck`, `test`, `validate`, `lint-facts`, `build --check` and `site:build`. Verify all pass, and `openspec validate browser-ui --strict` passes.
