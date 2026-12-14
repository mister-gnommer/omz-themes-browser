# omz-themes-browser

Web-based browser for picking [Oh My Zsh themes](https://github.com/ohmyzsh/ohmyzsh/wiki/Themes) by filters such as two-line prompt, git info, or user info.

The browser UI is not built yet. What exists is the theme catalog it will filter on: [`data/themes.json`](data/themes.json) lists every theme bundled with a pinned Oh My Zsh commit. Each theme has boolean tags (what the prompt shows, its layout, Nerd Font use, light/dark-background legibility).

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

## License

MIT, see [LICENSE](LICENSE). The theme data is derived from Oh My Zsh (MIT, © Robby Russell and contributors), see [NOTICE](NOTICE).

## TODO

- [ ] human verification:
    - [ ] filter dark- and light-friendly themes and judge if contrast assesment method was correct
> 🤖: ⚠️ Watch out: **xterm's default blue is very dark on black**, so many themes may come out not dark-friendly. Switching the reference palette is a one-line change once we see the results.
