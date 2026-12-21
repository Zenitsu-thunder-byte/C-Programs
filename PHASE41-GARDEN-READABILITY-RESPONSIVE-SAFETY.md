# Phase 41 — Garden Readability & Responsive Safety

This phase improves the playable meadow without changing its game logic or visual identity.

## Changes

- Increased important HUD, resource, plot, action-menu, guide, and footer text sizes.
- Enlarged small close, guide, details, category, inventory, and clear buttons to at least 44px.
- Made the contextual Plant / Water / Collect menu wider and easier to scan.
- Removed secondary micro-copy on narrow screens rather than compressing it to unreadable sizes.
- Improved seed-placement feedback and seed-picker readability.
- Added a short-height/high-zoom fallback at `700px` viewport height:
  - normal screens remain a one-window garden;
  - short screens can scroll vertically;
  - the garden canvas retains a safe minimum height instead of crushing controls.
- Preserved reduced-motion behavior.

## Files changed

- `src/styles/dashboard-garden-game.css`
- `PHASE41-GARDEN-READABILITY-RESPONSIVE-SAFETY.md`
