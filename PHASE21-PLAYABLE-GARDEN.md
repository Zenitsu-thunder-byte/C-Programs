# Phase 21 — Playable Garden MVP

The Garden dashboard is now a small account-scoped game powered by real Florivow activity rewards.

## Core loop

1. Complete a habit, focus mission, or verified movement activity.
2. Earn water drops.
3. Plant an unlocked species in an open plot.
4. Spend one water drop to advance the plant and earn Garden XP.
5. When the plant matures, click each visible harvest item directly on the plot.
6. Collect inventory, petals, and Garden XP.
7. Level up to unlock new plots and rarer plants.

## Included systems

- Six garden ranks with XP progress and plot expansion unlocks.
- Eight persistent plots, with later plots gated by Garden Level.
- Twenty-two species across fruit, fruit trees, vegetables, flowers, herbs, trees, water flowers, and fantasy plants.
- Individual clickable harvest items instead of a single generic harvest button.
- Perennial plants regrow after harvesting; annual crops clear the plot for replanting.
- Plant XP, watering totals, collection totals, species discovery, and harvest history.
- Seed Bank unlock levels and purchase restrictions.
- Field-guide category completion and next-unlock panels.
- Account-scoped local persistence plus JSON backup/restore support for the Garden Game state.
- A populated demo garden with one immediately collectible strawberry harvest.

## Performance approach

The garden uses React, CSS, small image assets, and emoji/SVG-style artwork. It deliberately avoids Three.js so it remains responsive on phones and mid-range laptops.
