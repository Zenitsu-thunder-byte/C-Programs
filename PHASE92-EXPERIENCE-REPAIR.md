# Phase 92 — Garden, Today, and Landing Experience Repair

## What changed

- Empty unlocked garden plots now open the seed picker directly. If a seed is already equipped, tapping the plot plants it immediately.
- The one-screen garden now inherits the available routed workspace height, so the demo banner no longer pushes garden controls below the viewport.
- Today resolves saved plants back to their WebP catalog artwork instead of rendering emoji fruit.
- The Today preview adds a subtle, reduced-motion-safe plant movement.
- Landing wheel smoothing now uses Lenis on capable pointer devices and falls back to native smooth scrolling on touch, data-saver, or constrained devices.
- Scroll-linked visual updates are animation-frame throttled, and reveal animation blur was removed to reduce paint cost.

## Verification

`npm run verify` passes lint, 186 tests, the project audit, and the production build.
