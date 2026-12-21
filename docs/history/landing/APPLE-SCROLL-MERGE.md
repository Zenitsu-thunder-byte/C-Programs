# Apple scroll story merge

Merged into the full Florivow project:

## Landing hero
- Six stage growth videos concatenated into `public/florivow-growth-story.mp4` (~36s, 1280×720, all-intra `-g 1` for smooth scrubbing)
- Apple-style pinned scrub: tall track (`320–420vh`) + sticky full-bleed video
- Scroll position maps to `video.currentTime` via `requestAnimationFrame`
- Stage captions, progress meter, and stage tabs (Seed → Sprout → Tree → Bloom → Fruit → Garden)
- Reduced-motion fallback: normal autoplay, no scrub

## Visual refresh
- Brighter cream paper and fresher greens on the public landing
- Full-viewport cinematic hero with glass stage panel
- Stronger CTA contrast

## Unchanged
- Auth, routing, onboarding, dashboard, garden, habits, fitness, profile
- Local storage namespacing and SPA rewrites

## Run
```bash
npm install
npm run dev
```
