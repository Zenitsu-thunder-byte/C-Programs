# Phase 29 — Compact Seed Bank

The Seed Bank has been redesigned to feel like an in-game plant inventory instead of a large shopping catalogue.

## Improvements
- Reduced plant card height and unnecessary empty space.
- Centered every plant image using a fixed artwork frame and `object-fit: contain`.
- Added separate category and rarity badges inside the image area.
- Added a clear lock badge and dimmed artwork for unavailable plants.
- Replaced disconnected price text with a compact petal-price badge.
- Added Regrows / One harvest information to each card.
- Shortened long descriptions to two visible lines.
- Improved purchase button labels for locked plants.
- Updated responsive grid:
  - 4 columns on large screens
  - 3 columns on regular desktops
  - 2 columns on tablets
  - 1 column on phones

## Files updated
- `src/components/GardenCommercePages.jsx`
- `src/styles/dashboard-garden-fitness.css`

## Verification
- `npm test` ✅ — 40/40 passing
- `npm run audit` ✅
