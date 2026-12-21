# Phase 105 — Tile Workspace Redesign

## Today

- Shows the complete mission plan by default instead of hiding most missions behind a collapsed view.
- Uses responsive photographic tiles: three columns on wide screens and a touch-friendly two-column grid on mobile.
- Selecting a tile expands its complete description, schedule, proof method, reward, Start action, and editing action inline.
- Keeps the focus mission and Garden preview compact so the mission grid appears sooner.

## Habits

- Removes the late release override that forced habit cards into horizontal rows.
- Restores the responsive tile collection and makes the selected habit span the full grid.
- Expanded details include the complete description, seven-day history, schedule, proof, reward, Start action, and management controls.
- Active, Archived, and proof filters wrap instead of becoming a horizontal-scrolling strip.

## Garden

- Removes the redundant persistent right panel and gives the plot canvas the full workspace width.
- Adds Ready, Growing, Needs water, and Open counts to one compact status bar.
- Keeps direct plot selection, Water, Harvest, Details, seed picking, progression, collection, weather ambience, and tutorials intact.
- Raises frequent controls toward 44px touch targets and improves plot-state label readability.

## Accessibility and motion

- Tile toggles expose their expanded state and associated detail regions.
- Keyboard focus remains visible on mission tiles.
- Reduced-motion mode disables new hover and expansion flourishes.
