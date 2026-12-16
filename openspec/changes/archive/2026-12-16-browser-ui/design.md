# Design

## Context

- `data/themes.json` is committed and deterministic. Each entry has `name`, `source` (a URL at the pinned commit) and `tags`, a map of 15 booleans. The top level carries `source`, `attribution` and `legibility` (`{palette: "tango", threshold: 3}`). Entries are in code-unit order, so `Soliah` comes before `agnoster`.
- Only two names fall outside `[a-z0-9_-]`: `Soliah` and `wezm+`. `wezm+` gives the same wiki anchor as `wezm`.
- The tooling is Node 26 with native type stripping, TypeScript 7 used for type checking only, and `node:test`. The root `tsconfig.json` sets no `lib`, so with `target: esnext` it already includes the DOM types.
- There are no runtime dependencies, and the earlier change committed to none for the site.
- `dist/` is gitignored. CI runs `fetch`, `typecheck`, `test`, `validate`, `lint-facts` and `build --check`.

## Goals / Non-Goals

**Goals:**
- Keep the page's logic in pure, unit-tested functions, with the DOM code as thin glue.
- Build and test offline, with no new dependencies, dev dependencies included.

**Non-Goals:**
- A deploy workflow. The site is not being published yet. The build stays compatible with GitHub Pages so publishing later only needs a workflow.
- Bundling, minification, and support for browsers without ES modules.

## Decisions

### Vanilla TypeScript and DOM, no framework
The page is one list of 142 entries and 15 controls. Plain DOM code handles that easily.
- *Alternatives:* Preact, Svelte or similar with Vite. Rejected: each adds dependencies and a toolchain for no gain at this size.

### Compile with `tsc`, keep `.ts` import paths
Browser sources live in `site/src/` and import each other with `.ts` extensions, so Node runs their tests directly. `site/tsconfig.json` stands alone and doesn't extend the root config, because the root sets `noEmit`. Its settings:
- `lib: ["esnext", "dom", "dom.iterable"]`
- `types: []`, so Node globals stay out
- `rootDir: "src"` and `outDir: "../dist"`, so `main.ts` compiles to `dist/main.js`
- `module: "esnext"`
- `rewriteRelativeImportExtensions`, which TS 7 supports, so the emitted imports end in `.js`
- `strict`, `noUncheckedIndexedAccess`, `erasableSyntaxOnly` and `verbatimModuleSyntax`, set explicitly
- tests excluded

Typecheck and build use the same config:
- `typecheck` becomes `tsc && tsc -p site --noEmit`
- only the site build emits

The root config adds `site/src/**/*.test.ts` to its includes. The test script lists two globs, `"scripts/**/*.test.ts" "site/**/*.test.ts"`, rather than relying on brace expansion.
- *Alternatives:* a bundler, rejected as a new dependency. Stripping types in a build script with Node's experimental API, rejected because the API is unstable.

### Module layout
| Module | Job | Tested |
|---|---|---|
| `facts.ts` | label, one-line description and group for each of the 15 facts, in display order | parity test against `data/themes.json` |
| `catalog.ts` | the site's own `Catalog` type; checks the parsed JSON and returns it sorted case-insensitively, or an error message | unit tests, plus a test that the real `data/themes.json` passes |
| `filters.ts` | the filter state, matching, and parsing and serializing state to and from the URL | unit tests |
| `links.ts` | wiki anchors with collision suffixes, and the `ZSH_THEME` line | unit tests |
| `view.ts` | the text and data the DOM shows: count text, entry view-model (true-fact labels, links, `.zshrc` line), palette note, footer content | unit tests |
| `main.ts` | loads the catalog, renders from `view.ts`, wires events, syncs the URL | typecheck plus manual check |

The pure modules never use DOM APIs, so their tests run under Node.

The site can't import types from `scripts/` because of its `rootDir`, so it defines its own `Catalog` type. The test that runs `catalog.ts` on the real `data/themes.json` keeps the two in line.

### The fact table belongs to the site
- Filters come from the site's fact table. Labels, descriptions and grouping are presentation, so they don't belong in the catalog format.
- At runtime, the catalog check requires every table fact on every entry and ignores extra facts. A missing fact means a broken catalog, so the page shows an error rather than guessing.
- In CI, a parity test asserts the table equals the catalog's tag keys exactly, so a vocabulary change fails the build until the page is updated.
- *Alternative:* adding labels to the catalog. Rejected because it would change the `theme-catalog` contract for a display concern.

The groups follow the spec's tag groups:
- Layout: two-line, right-prompt
- Content: user, host, time, exit-status
- Git: branch, status
- Path: full, short
- Environment: venv, language-version
- Font: nerd-font
- Background: light-friendly, dark-friendly

### A tri-state filter is three radio inputs in a fieldset
- The fieldset's legend is the fact label. The radios are labelled Show, Any and Hide, and share the unique name `f-<fact>`.
- Native radio groups give keyboard support (arrow keys) and a single labelled choice for screen readers, with no ARIA scripting.
- The form sets `autocomplete="off"`, and `main.ts` sets every radio from the URL state on load, so Firefox's restored form state can't disagree with the URL.
- *Alternative:* one button that cycles through the states. Rejected: the current state is hidden, and it needs custom ARIA.

### Count, reset and empty state
- The count is in an `aria-live="polite"` element.
- A "Reset filters" button always sits above the filters. The empty state repeats it next to the "no theme matches" message.
- After a reset, focus moves to the results heading (`tabindex="-1"`), because the empty-state button that had focus disappears.
- The error state uses `role="alert"`.
- Hidden entries use the `hidden` attribute, and the stylesheet has `[hidden] { display: none !important; }` so a `display` rule on list items can't override it.

### URL handling
- Parsing uses `URLSearchParams`. Repeated `show` or `hide` parameters are merged, and duplicates are harmless.
- Serializing writes `show` before `hide`, each listing facts in table order, so the same state always gives the same URL. It writes nothing when every filter is at don't care.
- Updates use `history.replaceState`, keeping the path and hash.
- *Alternative:* one parameter per fact, like `?two-line=1&time=0`. Rejected because the URLs come out longer with no benefit.

### Load the catalog with `fetch`, render once, toggle `hidden`
- `main.ts` fetches `new URL("themes.json", import.meta.url)`, which ties the catalog to the code's location.
- Relative URLs need the page to be served at its directory URL, with the trailing slash. GitHub Pages redirects to that form.
- The build copies `data/themes.json` byte for byte.
- All entries are rendered once. Each filter change only sets `hidden` and updates the count.
- *Alternative:* inlining the catalog into the JS at build time. Rejected: it hides the data file and makes the build output differ from the committed catalog.

The cost is that the page needs HTTP, because `file://` blocks `fetch`. That's why there is a serve script.

### Wiki links
- The link format is `https://github.com/ohmyzsh/ohmyzsh/wiki/Themes#<anchor>`. The anchor follows the spec rule, and collision suffixes are assigned in the page's (case-insensitive) order.
- The wiki tracks upstream master, not our pin, and its heading order may differ from ours, so the anchor is best effort. A wrong or missing section still opens the themes page.
- Manual verification checks the colliding pair and a sample.

### Build and serve scripts
- `scripts/site-build.ts` (`npm run site:build`) always writes to `dist/` and takes no output argument, so a bad argument can't wipe the wrong folder. It does four things:
  - empties `dist/`
  - runs `tsc -p site`
  - copies `site/index.html` and `site/style.css`
  - copies `data/themes.json`, `NOTICE` and `LICENSE`

  The build function itself takes the output folder, so a test can build into a temp dir. That test runs `tsc`, which makes `npm test` a few seconds slower. That's acceptable.
- `scripts/site-serve.ts` (`npm run site:serve`) is a small `node:http` static server for `dist/`:
  - binds to `127.0.0.1`, on `PORT` or 8080, and prints the URL
  - sends correct MIME types
  - refuses paths that resolve outside `dist/`, a check that lives in a pure, tested function

  It exists only because of the no-dependency rule.
- *Alternative:* `npx serve` or `http-server`. Rejected as a dependency, or a network fetch at run time.

### Styling
One CSS file, system fonts and no web fonts, so nothing is requested from third parties. The page follows `prefers-color-scheme` and has a visible `:focus-visible` outline. Filters sit in a sidebar on wide screens and stack above the list on narrow ones.

### CI
After `typecheck` and `test`, which already cover the site, CI runs `npm run site:build`.

## Risks / Trade-offs

- [Some wiki sections are missing, named differently, or ordered differently from ours] → the link still opens the themes page. Manual verification checks the colliding pair and a sample.
- [The fact table drifts from the catalog] → the parity test fails CI, and the runtime check shows an error rather than wrong results.
- [The page doesn't work when opened from disk] → the README says to use `npm run site:serve`.
- [Light and dark verdicts reflect Tango, not the user's own palette] → the page states the palette and threshold next to those filters.
- [A tag counts as shown even if only over SSH or under an option] → the page states the "true if ever shown" rule once, above the filters.
- [The serve script's live check can't reach its own port inside the agent sandbox] → the implementing agent runs that one check outside the sandbox.

## Manual verification

1. **Layout.** Run `npm run site:build` and `npm run site:serve`, then open the page at desktop width and at a phone-sized width (about 375px).
   - Expect the filters beside the list on desktop and above it on the phone width. Nothing overlaps or is cut off, in both light and dark system themes.
2. **Filters on known themes.** Set filters to match a theme you know, for example two-line must show and git-status must show.
   - Expect that theme in the list and the count to change with each filter.
3. **Contrast verdicts** (the README TODO). Filter by dark-friendly, then by light-friendly, and look at a few results and non-results in your own terminal.
   - Expect the verdicts to broadly match what you see. If they don't, the palette or threshold is wrong, not the page.
4. **Wiki links.** Click the wiki link for `agnoster`, `Soliah`, `wezm`, `wezm+`, and five random themes.
   - Expect each to open the themes wiki at that theme's section. Report any that land elsewhere, especially if `wezm` and `wezm+` are swapped.
5. **Notes, footer and error state.**
   - Read the note above the filters, the one next to the light and dark filters, and the footer, and open its `NOTICE` and `LICENSE` links. Expect:
     - the "true if ever shown" rule explained
     - Tango and 3:1 named
     - the copyright clearly labelled as Oh My Zsh's, the "not affiliated" statement naming the author, and both files opening
   - Then delete `dist/themes.json` and reload. Expect an error message, not an empty list.
6. **Keyboard and screen reader.** Without a mouse, tab through the filters, change a few with the arrow keys, empty the list, and reset from the empty state. If you have one, repeat with a screen reader.
   - Expect a visible focus outline at every step, focus on the results heading after the reset, and the count changes announced.
