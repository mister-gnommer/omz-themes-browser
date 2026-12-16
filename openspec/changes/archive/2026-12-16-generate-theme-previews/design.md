# Design

## Context

The verified cache contains themes, libraries and the license. It omits plugins and the OMZ entry point. The catalog builder serializes a fixed set of judged facts plus derived flags. The browser ignores extra flags.

## Goals / Non-Goals

Make local captures comparable and cheap to refresh. Keep normal builds independent of graphics tools. Each picture illustrates one session. It cannot establish every conditional fact or validate all contrast pairs.

## Decisions

### Capture the window

Use a local TypeScript command and a pinned Linux container image built from a digest-pinned base, exact package versions and verified font files. Target Podman, Xvfb, a graphical terminal (start with Konsole), keyboard automation and ImageMagick window capture. This preserves prompt hooks and cursor placement and avoids host desktop settings. Prove the combination on robbyrussell, bira, agnoster, blinks and emotty before bulk generation.

Prepare dependencies separately from capture. Reuse verified theme and lib files. Extract only additional required runtime files from the same upstream revision into a separate ignored cache and verify against committed hashes keyed to the accepted pin. Refresh those hashes during repin review. Load the OMZ entry point with updates disabled, an empty custom directory and no optional plugins. Enable emoji and emotty for emotty. Run each mode as an unprivileged user in a fresh offline container with read-only inputs, disposable home and isolated output. Never mount the checkout, host display or user configuration.

### Drive the session

Use alex@dev, a fixed UTF-8 locale, empty history and a deterministic sample repository with one modified tracked file. Prepare the home listing from the spec and configure colorized, single-row directory-first listing. Disable asynchronous Git through OMZ's setting so each prompt includes settled Git state. Wait for interactive readiness via a separate signal at each line editor start, preserving exit status. Send only the three visible commands. Require stable terminal pixels after the last signal, with a bounded timeout. Reject startup errors, missing commands or scroll loss.

Pin `libfaketime` in the image. Preload it only for Zsh and its children with `TZ=UTC`, `FAKETIME="2026-12-16 14:35:20"` and `FAKETIME_DONT_FAKE_MONOTONIC=1`. Use this same frozen instant in every mode. Keep the display, terminal emulator and capture driver outside the override so readiness deadlines still expire. Include the timestamp in the session fingerprint.

Render at double pixel density with fixed font fallback for emoji, Tango indices from the existing palette and black/white defaults per mode. Keep bold colors at their base index. Capture the terminal content at full width with spare rows, crop only unused vertical rows and add padding. Check against the terminal's row positions so right prompts and blank lines inside the session survive.

### Describe variants once

Keep a reviewed per-theme settings map shared by catalog generation and capture. Derive the new flag from map membership, outside facts records. On repin inspect changed themes for explicit light settings and reject unknown map keys. Leave the variable unset in both defaults. Set `SOLARIZED_THEME=light` before loading agnoster or blinks for the extra capture. Keep Tango constant to isolate the setting's effect.

### Regenerate locally

Use `npm run previews` for stale themes, `npm run previews -- agnoster` to force one and `npm run previews -- --all` for all. Reject unknown names before resolving output paths. Preserve exact names including Soliah and wezm+.

Store a sorted manifest under `data/previews/` with relative PNG paths, hashes, variant settings and per-theme input fingerprints. Include theme content, shared library and runtime hashes, applicable plugins, settings, session scripts, palette, font and image recipe. Compare content across pins to avoid unnecessary recaptures. Stage each theme's entire set in temporary storage and validate before replacing it. Prune only obsolete manifest-owned files on successful catalog-wide runs. Keep other records unchanged on targeted runs.

Run `npm run previews -- --check` in CI using committed inputs and file hashes. This catches stale assets without running upstream shell code. Keep rendering and publishing out of the site build.

## Risks / Trade-offs

- Changing clocks, terminal IDs and emoji selection can cause noisy binary diffs. Fix the fixture and compare repeated pilot captures. Avoid recording timestamps in PNG metadata.
- Solarized settings can reduce contrast on Tango. Label these as configured variants without changing verdicts.
- Git history retains superseded binaries. Measure the first full set and avoid rewriting unchanged files.

## Manual verification

- Compare the five pilot themes at normal display size on both backgrounds. Confirm readable glyph shapes, aligned right prompts, intact Powerline joins and an unobstructed cursor. Low contrast from the theme itself is expected in some modes.
- Compare both configured variants with their light defaults. Check that the setting changes the intended prompt segments while the terminal palette and sample session stay consistent.
