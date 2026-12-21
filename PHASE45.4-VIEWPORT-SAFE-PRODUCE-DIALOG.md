# Phase 45.4 — Viewport-safe produce dialog

The Harvest produce-details dialog is now mounted into `document.body` with a React portal.
This prevents the dashboard route-transition transform from becoming the containing block for
`position: fixed`, which previously pushed the dialog below the visible viewport on some desktop
window sizes and scroll positions.

Additional safeguards:
- Full dynamic-viewport backdrop sizing.
- Higher overlay stacking level.
- Bounded internal dialog scrolling.
- Top-aligned short-height layout while preserving centered dialogs on normal screens.
- Seed details and market confirmation dialogs use the same portal protection.
