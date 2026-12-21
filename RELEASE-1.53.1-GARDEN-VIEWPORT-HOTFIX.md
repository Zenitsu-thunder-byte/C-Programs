# Florivow 1.53.1 — Garden Viewport Hotfix

The desktop Garden screenshot exposed a cascade conflict rather than a gameplay failure.

- The meadow was still eligible for an older second grid-row placement, leaving a large empty band below the Garden tabs.
- A legacy desktop rule could restore the retired right-side status panel with `display: flex !important`.
- Both rules reduced the available meadow width and pushed the lower plot row below the viewport.

Release 1.53.1 adds a final, route-scoped viewport guard at the end of the authenticated stylesheet. The Garden body now owns one full-height grid row, the meadow is pinned to that row, the legacy panel stays removed, and desktop plots remain a full-width 4×2 grid. All species-specific growth artwork and direct plot interactions are preserved.
