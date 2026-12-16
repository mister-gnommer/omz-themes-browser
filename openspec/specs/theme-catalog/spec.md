# theme-catalog Specification

## Purpose

Provides a committed, deterministic catalog of objective facts about every theme bundled with one pinned Oh My Zsh commit. The theme browser filters on this catalog.

## Requirements

### Requirement: Pinned theme source
The catalog SHALL be derived from exactly one Oh My Zsh commit recorded in the repository. Fetching SHALL fail if any fetched theme or library file differs from the hashes recorded for that commit.

#### Scenario: Fetch pinned source
- **WHEN** a contributor runs the fetch command on a clean checkout
- **THEN** the theme and library files of the recorded commit are available locally, outside version control

#### Scenario: Corrupted or mismatched fetch
- **WHEN** a fetched file's hash differs from the recorded hash
- **THEN** fetch exits non-zero and names the file

#### Scenario: Catalog records its source
- **WHEN** the catalog is built
- **THEN** the output states the Oh My Zsh repository URL and the commit it was derived from

### Requirement: Repinning the source
A repin command SHALL move the recorded commit to a new one. The library-file hashes recorded for the previous commit SHALL stay unchanged until change detection has been run against the new commit and the user explicitly accepts the new hashes.

#### Scenario: Accept requires valid facts
- **WHEN** a contributor accepts a pending commit while facts records fail validation against its tree
- **THEN** the repin command refuses and lists the problems, leaving the baseline unchanged

#### Scenario: Repin preserves baseline
- **WHEN** a contributor repins to a newer commit and runs change detection
- **THEN** library changes are reported against the previous commit's hashes

### Requirement: Theme set
The theme set SHALL be every `*.zsh-theme` file in the pinned source except those named in a recorded exclusion list of files that are not themes. Each exclusion SHALL carry a reason.

#### Scenario: Non-theme excluded
- **WHEN** the pinned source contains `random.zsh-theme`, a launcher that defines no prompt
- **THEN** it is in the exclusion list and has no facts record or catalog entry

### Requirement: One facts record per theme
Every theme in the theme set SHALL have exactly one committed facts record, and no record SHALL exist for a file outside the theme set.

#### Scenario: Missing record
- **WHEN** a theme in the theme set has no facts record
- **THEN** validation fails and names the theme

#### Scenario: Orphan record
- **WHEN** a facts record exists for a file outside the theme set
- **THEN** validation fails and names the record

### Requirement: Fixed fact vocabulary
A facts record SHALL contain exactly these judged boolean tags: `two-line`, `right-prompt`, `user`, `host`, `git-branch`, `git-status`, `time`, `exit-status`, `path-full`, `path-short`, `venv`, `language-version`. It SHALL contain exactly one computed boolean fact, `nerd-font`.

#### Scenario: Unknown tag
- **WHEN** a facts record contains a tag outside the vocabulary
- **THEN** validation fails and names the record and tag

#### Scenario: Missing tag
- **WHEN** a facts record lacks a tag from the vocabulary
- **THEN** validation fails and names the record and tag

### Requirement: Tag truth rule
A judged tag SHALL be true if the theme's prompt can show the item under any condition: inside a git repository, after a failed command, over SSH, as root, when an optional Oh My Zsh plugin or tool is active, or when a theme option enables it. Otherwise it SHALL be false.

#### Scenario: SSH-only user and host
- **WHEN** a theme shows `user@host` only in SSH sessions, like `refined`
- **THEN** `user` and `host` are true

#### Scenario: Off-by-default theme option
- **WHEN** a theme shows the time only if the user sets a theme option such as `MLH_PRINT_TIME=true`
- **THEN** `time` is true

#### Scenario: Slot filled by an optional plugin
- **WHEN** a theme calls `ruby_prompt_info`, which shows nothing unless a Ruby version plugin is enabled
- **THEN** `language-version` is true

### Requirement: Layout tag definitions
`two-line` SHALL be true when the prompt block has two or more lines with visible content, counting lines a `precmd` hook prints directly above the prompt and ignoring leading and trailing blank lines. `right-prompt` SHALL be true when the theme assigns `RPROMPT` or `RPS1` anything other than an empty string, including output of helpers only.

#### Scenario: Leading newline only
- **WHEN** a prompt is a blank line followed by one line of content
- **THEN** `two-line` is false

#### Scenario: Right prompt from a helper
- **WHEN** a theme sets `RPROMPT='$(git_prompt_info)'`
- **THEN** `right-prompt` is true

#### Scenario: Info line printed by precmd
- **WHEN** `PROMPT` is one line but a `precmd` hook prints an info line above it
- **THEN** `two-line` is true

#### Scenario: Explicitly empty right prompt
- **WHEN** a theme sets `RPROMPT=''`
- **THEN** `right-prompt` is false

### Requirement: Content tag definitions
`user`, `host` and `time` SHALL be true when the prompt shows the user name, host name, or wall-clock time of day respectively. `exit-status` SHALL be true when the prompt visibly changes after a failed command, by exit code, symbol or color. Changes outside the prompt, such as the window title, SHALL NOT count.

#### Scenario: Date or durations are not time
- **WHEN** a prompt shows only a date, the time since the last commit, or the last command's duration
- **THEN** `time` is false

#### Scenario: Color-only failure signal
- **WHEN** a prompt symbol turns red after a failed command, as in `robbyrussell`
- **THEN** `exit-status` is true

### Requirement: Git tag definitions
`git-branch` SHALL be true when the prompt shows the current branch name. `git-status` SHALL be true when the prompt indicates working-tree or upstream state, such as dirty, staged, ahead or behind, by a marker or by a color change, including through Oh My Zsh library defaults.

#### Scenario: Library default dirty marker
- **WHEN** a theme calls `git_prompt_info` and does not override `ZSH_THEME_GIT_PROMPT_DIRTY`, whose library default is `*`
- **THEN** `git-status` is true

#### Scenario: Status without branch
- **WHEN** a theme calls `git_prompt_status` but never shows the branch name
- **THEN** `git-status` is true and `git-branch` is false

### Requirement: Path tag definitions
`path-full` SHALL be true when the prompt can show the whole working directory path, with or without `~` abbreviation. `path-short` SHALL be true when the prompt can show less than the whole path: a truncated path, only trailing segments, or a path relative to the repository root.

#### Scenario: Full path
- **WHEN** a prompt uses `%~` or `%d`
- **THEN** `path-full` is true

#### Scenario: Trailing segments
- **WHEN** a prompt uses `%c`, `%1~` or `%2~`
- **THEN** `path-short` is true

#### Scenario: Truncate only when long
- **WHEN** a prompt shows the full path but truncates it past a length limit
- **THEN** both `path-full` and `path-short` are true

### Requirement: Environment tag definitions
`venv` SHALL be true when the prompt shows the name of the active Python virtual environment or conda environment. `language-version` SHALL be true when the prompt shows a language or runtime version, such as Ruby, Node or Python.

#### Scenario: pyenv
- **WHEN** a theme calls `pyenv_prompt_info`, which shows a Python version
- **THEN** `language-version` is true

#### Scenario: Virtualenv name
- **WHEN** a theme calls `virtualenv_prompt_info`
- **THEN** `venv` is true

### Requirement: Evidence and confidence for judged facts
Every judged tag and the color list SHALL carry a one-line evidence string and a confidence of `high` or `low`.

#### Scenario: Missing evidence
- **WHEN** a judged fact has an empty evidence string or a confidence other than `high` or `low`
- **THEN** validation fails and names the record and fact

### Requirement: Recorded prompt colors
A facts record SHALL list every distinct foreground/background pair the prompt (`PROMPT`/`PS1`, `RPROMPT`/`RPS1` and lines a `precmd` hook prints) can render, across every environment branch of the theme's code (terminal capability, light/dark setting, root, SSH, success or failure) with the theme's configuration options at their defaults. Each color SHALL be a 256-color index (0–255) or `default`. Pairs whose foreground and background are both `default` SHALL be omitted.

#### Scenario: Text without background
- **WHEN** prompt text sets a foreground color but no background
- **THEN** the pair's background is `default`

#### Scenario: Environment branches
- **WHEN** a theme picks colors based on 256-color support or a light/dark setting
- **THEN** pairs from every branch are recorded

#### Scenario: Non-default theme option
- **WHEN** a color pair is reachable only by changing a theme option from its default, such as `AGNOSTER_GIT_INLINE=true`
- **THEN** the pair is not recorded

#### Scenario: Variable-driven color
- **WHEN** a color comes from a variable, such as `$fg[$NCOLOR]`
- **THEN** every value the theme can assign to that variable is recorded

#### Scenario: Reverse video
- **WHEN** text is wrapped in `%S…%s` or SGR 7
- **THEN** the pair is recorded with foreground and background swapped

### Requirement: Color normalization
Colors SHALL be normalized from every syntax themes use: `$fg`/`$fg_bold`/`$fg_no_bold`/`$bg`/`$bg_bold` names, `%F{}`/`%K{}` names or numbers (zero-padded too), `$FG[n]`/`$BG[n]`, and raw SGR codes (30–37, 40–47, 90–97, 100–107, `38;5;n`, `48;5;n`). Bold SHALL record the base color.

#### Scenario: Named color
- **WHEN** a theme uses `%F{yellow}` or `$fg[yellow]`
- **THEN** the color is recorded as `3`

#### Scenario: grey maps to black
- **WHEN** a theme uses `$fg[grey]` or `$fg[gray]`
- **THEN** the color is recorded as `0`, matching zsh's `colors` function

#### Scenario: Undefined color name
- **WHEN** a theme uses a name zsh does not define, such as `$fg[orange]`
- **THEN** the color is recorded as `default` with confidence `low`

#### Scenario: Bright SGR and bold
- **WHEN** a theme uses `\e[0;94m` or `$fg_bold[blue]`
- **THEN** the colors are recorded as `12` and `4` respectively

### Requirement: Computed nerd-font fact
`nerd-font` SHALL be computed from the theme source, not judged. It is true if and only if the source contains a Unicode Private Use Area code point, written literally or as a `\u`/`\U` escape, anywhere in the file including comments.

#### Scenario: Powerline glyph via escape
- **WHEN** a theme source contains `$''`
- **THEN** `nerd-font` is true

#### Scenario: Ordinary Unicode symbols
- **WHEN** a theme uses only non-private-use symbols such as `➜`, `✔` or emoji
- **THEN** `nerd-font` is false

### Requirement: Fact lint
A lint command SHALL check judged facts against deterministic source patterns and report every contradiction. At minimum: `git_prompt_info` implies `git-branch`; `%n` or `whoami` implies `user` (`$USER` is not a rule: themes mostly compare it rather than show it); `%m`/`%M` or `$HOST` implies `host`; `%*`, `%T` or `%t` implies `time`; a used color literal must map to a recorded color.

#### Scenario: Contradiction found
- **WHEN** a theme's source calls `git_prompt_info` and its record says `git-branch` is false
- **THEN** lint exits non-zero and names the theme, tag and pattern

#### Scenario: Reviewed exception
- **WHEN** a record carries a lint waiver naming the rule, the matched detail and a non-empty reason
- **THEN** lint does not report that contradiction

### Requirement: Source and brief hashes per record
Each facts record SHALL store the SHA-256 hash of the theme file and of the tagging brief it was produced with.

#### Scenario: Theme hash mismatch
- **WHEN** a record's stored theme hash differs from the theme file in the pinned source
- **THEN** validation fails and names the theme as stale

### Requirement: Change detection
A change-detection command SHALL report new, changed and removed themes, records produced with an outdated tagging brief, and changed library files with the themes that reference functions or variables those files define.

#### Scenario: Upstream theme changed after repinning
- **WHEN** the pinned commit is updated and one theme file's content changed
- **THEN** the command lists that theme as changed and lists no unchanged themes

#### Scenario: Library change mapped to themes
- **WHEN** `lib/git.zsh` changed between the baseline and the pinned commit
- **THEN** the command reports it and lists the themes that call functions defined in it, such as `git_prompt_info`

#### Scenario: Brief changed
- **WHEN** the tagging brief changes after records were produced
- **THEN** the command lists every record carrying the previous brief hash

### Requirement: Deterministic catalog output
The build SHALL merge records and computed verdicts into one committed catalog file with entries sorted by theme name. The same inputs SHALL produce byte-identical output. Evidence and confidence SHALL NOT appear in the catalog.

#### Scenario: Rebuild without changes
- **WHEN** the build runs twice with no input changes
- **THEN** the catalog file is byte-identical both times

#### Scenario: Catalog entry contents
- **WHEN** the catalog is built
- **THEN** each entry contains the theme name, a link to its source file at the pinned commit, every tag value, `nerd-font`, and the legibility verdicts

#### Scenario: Catalog carries attribution
- **WHEN** the catalog is built
- **THEN** it includes the Oh My Zsh copyright line and license name

### Requirement: Stale catalog check
The build SHALL offer a check mode that exits non-zero when the committed catalog differs from a fresh build, without writing it.

#### Scenario: Facts changed without rebuild
- **WHEN** a facts record changes and the catalog is not rebuilt
- **THEN** the check mode exits non-zero

#### Scenario: Repin in progress
- **WHEN** the source record still has a pending commit
- **THEN** the check mode exits non-zero, because the pending tree was never verified against recorded hashes

### Requirement: Attribution and license notice
The repository SHALL credit Oh My Zsh as the source of the theme data, include its MIT license notice for derived content, and state that facts quote short fragments of theme source as evidence.

#### Scenario: README credits source
- **WHEN** a visitor reads the README
- **THEN** it names Oh My Zsh, links to it, and points to the license notice

### Requirement: Explicit light variant
Each generated catalog entry SHALL include a boolean `tags.light-variant` derived from the availability of a documented theme setting specifically for light backgrounds. This flag SHALL be independent of contrast verdicts, generated image availability and the fixed facts record vocabulary.

#### Scenario: Explicit setting
- **WHEN** building the catalog at the current pin
- **THEN** only `agnoster` and `blinks` have the flag set to true, both supporting `SOLARIZED_THEME=light`

#### Scenario: Readable without special configuration
- **WHEN** a theme passes light contrast checks but lacks a dedicated light setting
- **THEN** `light-friendly` is true and `light-variant` is false
