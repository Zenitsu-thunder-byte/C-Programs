# Phase 43 — Garden CSS Consolidation

The living meadow keeps the same active selector order, but its CSS is no longer maintained as one 141 KB file with several abandoned garden designs above it.

## New structure

```text
src/styles/garden/
  garden-artwork.css       Seed fallback artwork and picker foundation
  garden-layout.css        One-screen shell, meadow scene, plots, and modals
  garden-growth.css        Growth stages, ripe feedback, and plant animation
  garden-locked-plots.css  Storybook locked-patch scenery
  garden-theme.css         Fresh meadow palette and rarity colors
  garden-sidebar.css       Guide, status, and unlock cards
  garden-actions.css       Context menu, seed placement, and inventory actions
  garden-ambience.css      Clouds, pond ripples, wildlife, grass, and water FX
  garden-responsive.css    Readability, touch targets, zoom, and short-height safety
```

`AuthenticatedApp.jsx` imports these files in the same cascade order as the original stylesheet, so later phase refinements continue to override earlier foundations intentionally.

## Removed safely

The obsolete Phase 21/24/25 page shells were no longer rendered by the current garden. The cleanup removed approximately 92 unused selectors, including:

- `.farmstead-*` layout and scenery
- `.garden-game-hero`
- `.garden-game-shell`
- `.garden-game-world`
- `.garden-game-map`
- Old card-based plot, help, and unlock-panel rules

The seed emoji fallback and current seed-picker foundation were retained in `garden-artwork.css`.

## Result

- Before: 141,626 bytes, 3,844 lines, one file
- After: 104,354 bytes, 3,451 lines, nine focused files
- Reduction: 37,272 bytes and 393 lines
- CSS reduction: approximately 26.3%

## Verification

- 52 automated tests pass
- Project audit passes
- Every new CSS module has balanced braces
- The authenticated import order is covered by a regression test
- A regression test ensures abandoned farmstead selectors do not return
