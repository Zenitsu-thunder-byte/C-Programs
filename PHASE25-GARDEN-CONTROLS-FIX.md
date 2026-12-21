# Phase 25 — Garden Controls Fix

Fixed the non-working and misleading controls in the farm-style Garden page.

## Fixed controls
- **Shop** now opens the Seed Bank page.
- **Inventory** now opens the Harvest/collection page.
- **Quests** scrolls to and highlights the daily goals panel.
- **Achievements** opens the Progress page.
- **Expand Land** scrolls to and highlights the next locked plot.
- **Plant** opens the seed picker for the next empty unlocked plot.
- **Water** waters the next eligible plant and explains when water is unavailable.
- **Harvest** now collects all ready items from the next harvestable plot.
- The visible **Harvest all** chip is now a real button instead of a non-clickable label.
- **Decor** toggles a visible flower border around the meadow.
- **Build** toggles a visible greenhouse in the farm world.
- **Map** scrolls to and highlights the garden collection/map information.

## Additional improvements
- Added full-harvest reward handling, XP, petals, inventory, history, and regrowth behavior.
- Added keyboard focus states.
- Added clear highlight feedback when navigating to goals, locked plots, or map details.
- Added automated tests for the garden controls.

## Verification
- `npm test` ✅ — 39/39 tests passing
- `npm run audit` ✅
