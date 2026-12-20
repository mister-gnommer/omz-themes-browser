# omz-themes-browser

Web-based browser for picking [Oh My Zsh themes](https://github.com/ohmyzsh/ohmyzsh/wiki/Themes) by filters such as two-line prompt, git info, or user info.

The page filters the theme catalog [`data/themes.json`](data/themes.json), which lists every theme bundled with a pinned Oh My Zsh commit. Each theme has boolean tags (what the prompt shows, its layout, Nerd Font use, light/dark-background legibility), and each filter can require a tag, exclude it, or ignore it.

## Browse locally

```sh
npm ci
npm run site:build   # bundle the page with Vite into dist/ (separate from the catalog `build`)
npm run site:serve   # serve dist/ at http://127.0.0.1:8080/ (PORT to change)
```

The build runs offline after installation. Publish the contents of `dist/` at any static HTTP path, including a GitHub Pages project directory. Rebuild after source changes.

Opening `dist/index.html` straight from disk doesn't work: browsers block loading the catalog over `file://`.

Open **Choose your filters** and select features to add them to the panel.
Each starts neutral. Choose **Yes** to require it or **No** to exclude it.
Remove a row to clear its answer. On phones, **Jump to selected filters** takes
you to the latest addition.

Only answered filters are shared. For example,
`http://127.0.0.1:8080/?show=git-status&hide=time` opens with Git status
set to Yes and Clock set to No.

Search by part of a name and use the star to save favorites in this browser.
Stars sync across tabs that share browser storage. Each tab keeps its own search and filters.
**Favorites only** combines with search and the selected filters. **Reset filters**
clears all three constraints and the selected rows, keeping stars and display choices.
Reloading restores saved stars and the answers in the URL. If storage is blocked,
stars last only until reload.

**Preview background** starts with dark above light. Pick either alone or
select **Both**. The header button changes the page colors independently.
Use **Configured light** on supported themes to compare light settings.
Open any image to enlarge it, choose **Full size** to inspect details and
press Escape to return. **Details** lists the theme's features and setup line.
**Copy** copies just the `ZSH_THEME` line for `.zshrc`, even when previewing
a configured variant. If clipboard access fails, copy the displayed line manually.

## Deploy to GitHub Pages

In the repository's **Settings → Pages → Build and deployment**, set **Source**
to **GitHub Actions**. The project URL is
<https://mister-gnommer.github.io/omz-themes-browser/>.

Every push to `main` runs CI and publishes the same `dist/` directory that
passed the browser tests. Pull requests run checks only.

To redeploy without a new commit, open **Actions → ci → Run workflow**, select
`main` and click **Run workflow**. Manual runs on other branches only run checks.

## Setup

Requires Node ≥ 24 (see `.nvmrc`).

```sh
npm ci
npm run fetch      # download the pinned Oh My Zsh themes and lib into .cache/
npm test
npm run validate   # facts records are complete and match the pinned source
npm run lint-facts # judged facts agree with deterministic source patterns
npm run build      # regenerate data/themes.json (--check to verify it is current)
```

## How the data is made

Facts about each theme live in [`data/facts/`](data/facts), one file per theme. Agents fill in the judged parts by reading the theme source, following [`tagging/BRIEF.md`](tagging/BRIEF.md). Scripts compute everything else: hashes, `nerd-font`, and legibility verdicts. The rules are specified in [`openspec/`](openspec).

To move to a newer Oh My Zsh:

1. `npm run repin -- <full-commit-sha>`, then `npm run detect-changes` to list new, changed and removed themes, records tagged with an older brief, and themes affected by library changes.
2. Re-tag the listed themes with the brief, then `npm run stamp -- <themes>`, `npm run validate` and `npm run lint-facts`.
3. `npm run repin -- --accept`, then `npm run build`.

Changing the reference palette or the contrast threshold in [`scripts/lib/legibility.ts`](scripts/lib/legibility.ts) also needs a `npm run build`.

## Terminal previews

Run `npm run fetch` first. Local generation needs Linux, Podman, curl and tar. The first
build downloads the pinned Debian image and packages, JetBrains Mono NL Nerd Font
Mono and additional Oh My Zsh files. Each capture runs as an unprivileged user in
a fresh, offline container with its own Xvfb display. CI and the static site build
need no container.

```sh
npm run previews             # refresh missing, damaged or stale sets
npm run previews -- blinks   # force all modes for one exact catalog name
npm run previews -- --all    # force every theme
npm run previews -- --check  # check metadata and hashes without rendering
```

Keep `data/previews/manifest.json` and the PNGs together in Git. Each theme has
`dark.png` and `light.png` with default settings. A true `light-variant` tag
adds `light-variant.png` with the setting recorded in the manifest. This is
independent of the contrast verdict. Both light captures use the same Tango palette.

The session shows `ls`, `cd projects/atlas` and `false` in an 80-column XTerm.
Only emotty loads plugins (emoji and emotty). To review a repin, extract
the new upstream archive and compare the files listed in
`scripts/preview/runtime.sha256`. Review new dependencies and light settings
in changed themes, update `scripts/lib/light-variants.ts` if needed, then
replace the checksum file's comment with the accepted commit and refresh its
SHA-256 lines from the reviewed tree. Rebuild the catalog, regenerate previews
and run the check above. If a cached download fails verification, remove only
the reported cached file and retry.

## License

MIT, see [LICENSE](LICENSE). The theme data is derived from Oh My Zsh (MIT, © Robby Russell and contributors), see [NOTICE](NOTICE).

## TODO

- [ ] human verification:
    - [ ] filter dark- and light-friendly themes and judge if contrast assesment method was correct
> 🤖: ⚠️ Watch out: **xterm's default blue is very dark on black**, so many themes may come out not dark-friendly. Switching the reference palette is a one-line change once we see the results.

## Browser tests

After `npm ci`, install the Chromium headless shell once per Playwright version.
The suite starts its own server on port 4173 and tests the built site under a nested path.

```sh
npx playwright install --only-shell chromium
npm run site:build
npm run test:e2e
```
