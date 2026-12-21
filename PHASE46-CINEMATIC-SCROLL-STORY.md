# Phase 46 — Cinematic Scroll Story

Added a new pinned, full-screen editorial chapter immediately after the growth hero.

## Motion
- Four scroll-controlled chapters: seed, action, growth, return.
- Sticky 430vh scene with eased requestAnimationFrame progress.
- Layered image crossfades, perspective tilt, scale, moving grid, ambient glows, orbit line, and progress bar.
- Chapter copy transitions with the artwork as the user scrolls.

## Performance and accessibility
- No new animation dependency or extra video decoder.
- Passive scroll listener with one requestAnimationFrame painter.
- Existing optimized local artwork is reused.
- Responsive mobile composition.
- Reduced-motion mode becomes a static, readable scene.

## Files
- `src/components/landing/CinematicScrollStory.jsx`
- `src/styles/landing-cinematic-story.css`
- `src/components/LandingPage.jsx`
