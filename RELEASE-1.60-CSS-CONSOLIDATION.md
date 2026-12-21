# Florivow 1.60 — CSS consolidation

This release hardens the visual architecture without redesigning the approved experience.

## Improvements

- Replaced 41 direct authenticated-app stylesheet imports with one documented manifest.
- Preserved the exact audited cascade order across Today, Garden, Progress, Profile, and accessibility layers.
- Isolated Harvest metric layout rules from generic `.lumora-card` components.
- Added a CSS ownership guide for future work.
- Added a CSS budget gate covering entry count, duplicate imports, `!important` usage, lines, bytes, and final accessibility-layer order.
- Added Phase 111 regression tests for the consolidated architecture.

## Verification

Run `npm run verify` to execute linting, the full regression suite, project and CSS audits, and the production build.
