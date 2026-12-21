# Phase 12 — Stronger Scroll Effects

The Phase 11 motion felt weak because reveals fired too early and most movement was a small one-time fade-up.

## Changes
- Reveal trigger moved later: 20% intersection with a -14% bottom viewport margin.
- Removed broad pre-reveal behavior for off-screen content.
- Section headings now rise 138% through clipping masks with blur and rotation recovery.
- Cards enter from 86px below with perspective, scale, blur, and a 115ms stagger.
- Supporting copy now travels 58px instead of 20px.
- Every major landing section receives continuous scroll-linked x/y drift.
- The Plant / Pause / Return / Grow chapter is full-bleed with much stronger opposing parallax, vertical motion, rotation, moving light, and a responsive background ring.
- Reduced-motion behavior remains supported.

## Validation
- 19 automated tests pass.
- Project audit passes all JavaScript/JSX, CSS, import, button-type, and asset checks.
- A Vite production build could not be run in the OpenAI environment because its internal npm mirror returns 404 for `yocto-queue@0.1.0`. Run `npm install` and `npm run dev` locally.
