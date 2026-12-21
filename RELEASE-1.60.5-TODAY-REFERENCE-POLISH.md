# Florivow 1.60.5 — Today Reference Polish

This release uses the supplied authenticated dashboard image as the visual target for the Today workspace while preserving Florivow’s existing mission, reward, timer, garden, and routing behavior.

## What changed

- Reframed the Today header as a warm photographic sprout hero with the greeting, stronger headline hierarchy, resource tiles, and demo account action.
- Added a dedicated **Today at a glance** card so the focus mission no longer has to carry every piece of hierarchy by itself.
- Converted the focus mission into a bright utility card with real activity photography, one primary action, lightweight progress evidence, and an Up next rail.
- Refined the live Garden preview into the airy blue/green companion panel shown in the reference.
- Flattened the All missions experience into one continuous three-column photo grid while keeping semantic period grouping in the DOM.
- Tightened the wide desktop sidebar to 16.5rem while preserving the readable typography from 1.60.3.
- Shortened the sidebar date format and restored normal AM/PM casing.
- Added the Today-specific visual layer as a route-scoped stylesheet loaded with the lazy Today chunk instead of increasing the authenticated global CSS manifest.

## Validation

- `npm test`: 226/226 tests pass.
- `node scripts/project-audit.mjs`: pass.
- `node scripts/css-budget.mjs`: pass at the existing authenticated CSS limits.

No reward, timer, garden growth, authentication, cloud-sync, or navigation data logic was removed.
