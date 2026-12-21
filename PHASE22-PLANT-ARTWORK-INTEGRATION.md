# Phase 22 — Plant Artwork Integration

Implemented the generated plant artwork throughout the playable garden catalog.

## What changed
- Added individual artwork assets for all 22 plant species in `src/assets/garden/`.
- Updated `src/data.js` so every seed entry now uses a dedicated image.
- Switched catalog artwork rendering to a new `tile` image style.
- Updated `src/components/SeedArtwork.jsx` so rounded plant tiles render cleanly without extra gradient overlays.

## Result
- Common, uncommon, rare, epic, mythic, and legendary plant cards now all show custom fruit/tree/flower artwork.
- Locked and unlocked seed cards now look visually complete and consistent.
