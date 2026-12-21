# Phase 26 — Centered Garden Modals

## Fixes
- Garden dialogs now render through a React portal into `document.body`.
- Plant detail and seed selection dialogs remain centered relative to the viewport instead of an animated dashboard container.
- Removed the mobile bottom-sheet positioning rule.
- Added safe dynamic-viewport max height and internal scrolling.
- Added a dedicated centered plant artwork showcase inside the plant detail dialog.
- Plant artwork now has consistent dimensions, spacing, stage badge placement, and shadow.

## Updated files
- `src/components/EnhancedPages.jsx`
- `src/styles/dashboard-garden-fitness.css`

## Verification
- `npm test` — 39/39 passed
- `npm run audit` — passed
