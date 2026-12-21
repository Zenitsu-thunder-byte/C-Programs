# Cinematic cursor reveal — final redesign

The previous blob-shaped picture portal has been replaced with a restrained, full-frame reveal.

## What changed

- The effect now modifies the exact video frame beneath the cursor instead of showing a different garden image.
- A wide feathered fog mask removes visible portal edges.
- Colour, light, contrast, and depth are enhanced only inside the reveal.
- The reveal follows with smooth spring motion and expands only slightly with cursor speed.
- No labels, rings, badges, borders, or neon glow.
- No second video is decoded, which keeps the effect lighter than a duplicated-video implementation.
- The effect is disabled for touch devices and reduced-motion preferences.

## Run

```bash
npm install
npm run dev
```
