# Florivow cinematic hero video upgrade

The landing page now uses a new 30-second growth story assembled from three
ten-second cinematic clips:

1. `public/hero-clips/florivow-hero-01-seed-awakening.mp4`
2. `public/hero-clips/florivow-hero-02-sprout-emerging.mp4`
3. `public/hero-clips/florivow-hero-03-garden-blooming.mp4`

The existing adaptive hero paths have been replaced with the new sequence:

- `public/florivow-growth-story-desktop.mp4` — 1280×720, 24 fps, 30 seconds
- `public/florivow-growth-story-mobile.mp4` — 720×1280, 24 fps, 30 seconds

The six scroll-story milestones are mapped at five-second intervals. Data-saver,
reduced-motion, low-memory, and lower-powered-device behavior remains intact.

Optimized WebP source keyframes are kept in `media-sources/hero-keyframes/`.
