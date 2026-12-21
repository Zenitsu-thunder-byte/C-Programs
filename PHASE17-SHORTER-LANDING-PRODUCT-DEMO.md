# Phase 17 — Shorter landing journey and product preview

## What changed

- Reduced the cinematic hero scroll length from 300–340vh to 248vh on desktop, 225vh on tablet, and 210vh on mobile.
- Replaced the separate belief and daily-loop chapters with an interactive product preview immediately after the hero.
- Added a three-step preview: complete a focus mission, earn one water drop, and water a seed so it sprouts.
- Kept the imperfect-week story, but tightened its copy and spacing.
- Combined the old System and Features chapters into one system-and-safeguards section.
- Removed the repetitive landing stats chapter.
- Shortened FAQ from four questions to the three most important product boundaries.
- Updated the public header, footer, and full-screen navigation to use Home, Live demo, System, and FAQ.
- Added responsive and reduced-motion styling for the new preview.

## Validation

- 24 automated tests pass.
- Project audit passes.
- JSX syntax was checked with the TypeScript compiler parser.
- All landing CSS was parsed successfully with PostCSS.

## Environment note

A full Vite production build could not be rerun in the current environment because the configured package registry returned a 404 for `yocto-queue@0.1.0` during `npm ci`. The source syntax, CSS syntax, local imports, project audit, and dependency-free test suite were still validated.
