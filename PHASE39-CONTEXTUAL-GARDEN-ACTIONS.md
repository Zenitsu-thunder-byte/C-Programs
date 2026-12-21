# Phase 39 — Contextual Garden Actions

The garden controls now behave like a farming game instead of a repeated dashboard toolbar.

## Changes

- The left rail now contains inventory destinations only: **Seeds**, **Seed Bank**, and **Basket**.
- Touching an unlocked plot selects it and opens a compact floating action menu beside the plot.
- The menu contains **Plant**, **Water**, and **Collect**; unavailable actions stay muted while the usable action receives a clear colour highlight.
- Plant details remain available from the selected-plot menu.
- Choosing a seed equips it instead of planting immediately.
- On pointer devices, the equipped seed artwork follows the cursor until an empty plot is selected.
- Touch devices receive a persistent equipped-seed banner and highlighted valid planting targets.
- `Escape`, the banner close button, and the footer cancel control safely leave seed-placement mode.
- The repeated bottom action buttons were replaced by a compact contextual status strip. Mobile keeps inventory shortcuts because the desktop side rail is hidden there.
- Added keyboard focus states, reduced-motion behaviour, and responsive popover layouts.

## Verification

- 45 automated tests pass.
- Project audit passes.
- JSX syntax parses successfully.
- CSS braces are balanced.
