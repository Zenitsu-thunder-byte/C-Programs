# Phase 30 — Seed Bank Badge Visibility

Fixed all Seed Bank category and rarity labels.

## Problem
The plant artwork used a higher stacking layer than the rarity badges, so labels such as Common, Uncommon, Rare, Epic, Mythic, and Legendary could disappear behind the image.

## Changes
- Added a dedicated badge row above every plant image.
- Raised category, rarity, and lock badges above the artwork layer.
- Kept long categories such as `Water Flower` fully visible.
- Added distinct readable styles for:
  - Common
  - Uncommon
  - Rare
  - Epic
  - Mythic
  - Legendary
- Added responsive badge sizing for narrower desktop cards.

## Verification
- `npm test` ✅ (40/40 passing)
- `npm run audit` ✅
