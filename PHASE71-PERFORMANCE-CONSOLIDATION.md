# Phase 71 — Performance Consolidation

## Authentication

- Replaced the 5,710-line layered authentication stylesheet with one 849-line source of truth.
- Preserved the compact clear-glass sign-in, create-account, and Demo Garden flow.
- Kept the form pane in normal document flow to prevent the collapsed-card regression.
- Reduced the main desktop glass blur to 12px and the mobile blur to 8px.
- Removed duplicate CSS garden scenery because the clean background plate already contains the scene.
- Added reduced-motion, reduced-transparency, safe-area, forced-colour, short-screen, and mobile handling.

## Landing film

- Desktop film reduced from about 17.9 MB at 1920×1080 to about 8.5 MB at 1440×810.
- Mobile film reduced from about 9.8 MB at 1280×720 to about 4.4 MB at 854×480.
- Both files remain H.264, 24fps, silent, and fast-start optimized.
- Devices with four or fewer logical cores now receive the lightweight mobile film.
- The cursor colour-reveal compositor only runs on capable desktop devices.

## Dashboard motion

- Removed animated blur from route reveals, headings, chips, and metric entrances.
- Reveals now use opacity, translate, and scale only.
- Retained reduced-motion fallbacks and existing interaction feedback.

## Validation

- 105 automated tests pass.
- Project audit passes.
- Media transfer budgets are covered by regression tests.
- Authentication stylesheet size and normal-flow layout are covered by regression tests.
