# Phase 28 — Single-Screen Bush Garden

The playable Garden has been rebuilt into one fixed game window so the player can manage every plot without scrolling down the page.

## Main changes
- The Garden locks to the available viewport while active.
- The data-safety banner is temporarily hidden in Garden mode to preserve game space.
- All eight plots remain visible inside one window.
- Plots use compact bush-style visuals instead of tall dashboard cards.
- Touching an empty bush opens the seed picker for that exact plot.
- Every planted bush has a dedicated Water button.
- Ripe fruits, flowers, herbs, crops, and fantasy items appear as small clickable icons on the bush.
- Items can be collected one at a time by touching them or collected together with the Collect button.
- Added compact resource, XP, Seed Bank, basket, planting, watering, and collecting controls.
- The interface adapts to desktop, tablet, and mobile without requiring page scrolling.

## Files updated
- `src/components/EnhancedPages.jsx`
- `src/styles/dashboard-garden-game.css`
- `tests/gardenControls.test.js`

## Validation
- `npm test` ✅ — 40/40 tests passing
- `npm run audit` ✅
