# Tasks

## 1. Catalog and inputs

- [x] 1.1 Share the light settings map between capture and catalog generation. Test unknown keys, both variants and unchanged verdicts. Rebuild the catalog and verify exactly two true flags.
- [x] 1.2 Prepare verified runtime extras alongside cached sources. Test pending pins, missing dependencies and corrupted hashes fail before execution. Document plugin selection and repin steps in README.

## 2. Terminal capture

- [x] 2.1 Pin the image, terminal profile and fonts. Document local prerequisites and verify an offline, unprivileged smoke session with only synthetic user data and no host display.
- [x] 2.2 Drive the four prompts on the virtual display. Check listing colors, home and repository paths, dirty main branch, final status 1 and bounded failure on missing readiness.
- [x] 2.2a Freeze shell wall time as specified in the design. In a separate probe, compare a Zsh prompt timestamp and external `date` against the fixed instant across runs separated by more than a second in each mode. Verify a stalled session still times out.
- [x] 2.3 Implement window capture, crop and padding. Exercise all modes of the five pilot themes twice. Verify PNG dimensions, palette, font settings, cursor, prompt rows and no startup errors or clipping. Compare repeated captures and resolve unstable session inputs.

## 3. Regeneration and integration

- [x] 3.1 Implement manifest fingerprints and the default, named and full commands. Test unchanged runs, input changes, missing or corrupt images, exact names, unknown names, safe pruning and preservation after a failed capture.
- [x] 3.2 Implement read-only verification and wire it into CI. Test stale inputs, wrong settings, extra and missing files and hash mismatches without a container. Document commands, asset layout and attribution in README and NOTICE.
- [x] 3.3 Generate the versioned preview set and manifest. Confirm 286 PNGs, report size, verify a second default run changes nothing and run the documented check.
- [x] 3.4 Run typecheck, tests, validation, facts lint, catalog freshness and offline site build. Confirm existing filters still pass with the additional flag.
