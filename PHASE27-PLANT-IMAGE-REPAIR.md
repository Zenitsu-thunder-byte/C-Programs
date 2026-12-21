# Phase 27 — Plant Image Repair

Fixed missing plant artwork in saved garden plots.

## Root cause
Older saved plot records contained stale Vite asset URLs. Those persisted URLs overrode the current catalog artwork after project updates, which caused broken images for plants such as Orange Tree and Sunflower.

## Fixes
- Catalog artwork now always takes priority over stale saved artwork paths.
- Existing saved plots automatically remove transient image fields on load.
- New planted crops no longer persist bundled image URLs to local storage.
- Watering and harvesting keep plot data free of transient artwork paths.
- `SeedArtwork` now detects failed images and falls back to the plant emoji artwork instead of showing a broken image icon or alt text.

## Verification
- `npm test` ✅ (39/39 passing)
- `npm run audit` ✅
