# Phase 19 — Modern product preview redesign

The landing-page product preview was rebuilt to remove the old browser-window and dashboard-sidebar appearance.

## Changes

- Replaced the decorative browser dots and sidebar with a compact product toolbar.
- Added a clearer hierarchy: daily heading, verified focus mission, reward/evidence signals, and living garden.
- Added a progress ring and distinct ready/completed mission states.
- Added a richer CSS garden scene with sunlight, clouds, layered hills, soil, pebbles, seed, leaves, bud, and particles.
- Expanded the interaction from a small seed animation into a full seed → water-ready → sprouted sequence.
- Added a growth meter that responds to the three preview steps.
- Improved mobile layout and reduced-motion fallbacks.

## Validation

- Node test suite passes.
- Project audit passes.
- Landing JSX syntax was parsed successfully.
- A full Vite build still requires installing dependencies; the current package mirror is missing the `yocto-queue` tarball.
