# Phase 7 — Cinematic Story Consistency

## What changed

- Trimmed the final baked-in `Florivow` title from both desktop and mobile videos.
- Preserved the original H.264 frames with stream-copy trimming, so the footage was not re-compressed.
- Capped scroll scrubbing at the final clean garden frame.
- Rebuilt the final identity as responsive HTML with a single Florivow lockup and CTA.
- Added a lightweight stage colour wash that changes across Seed, Sprout, Tree, Bloom, Fruit, and Garden.
- Added a short exposure bridge at stage boundaries to soften the largest camera/environment changes.
- Added small stage-specific object-position adjustments to keep subjects in a more consistent visual zone.
- Updated reduced-motion playback to loop before the removed title section.

## Media result

- Desktop: 2560×1440, 24 fps, approximately 43.3 MB, 34.92 seconds.
- Mobile: 1600×900, 24 fps, approximately 20.2 MB, 34.92 seconds.
- No additional video generation or lossy re-encoding was used in this phase.

## Files added or changed

- `public/florivow-growth-story-desktop.mp4`
- `public/florivow-growth-story-mobile.mp4`
- `src/components/LandingPage.jsx`
- `src/styles/landing-cinematic-consistency.css`
