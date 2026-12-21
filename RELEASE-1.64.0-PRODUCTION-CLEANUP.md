# Florivow 1.64.0 — Production Cleanup

This release removes maintenance debt without changing Florivow's approved visual direction.

## What changed

- Removed 11 legacy CSS source files that were no longer imported. Their active rules had already been consolidated into `garden-refinements.css`, `authenticated-refinements.css`, `workspace-components.css`, and `workspace-final.css`.
- Updated historical regression tests to validate the consolidated owners instead of duplicate legacy sources.
- Added `src/styles/landing.css` as the single public landing stylesheet manifest, preserving the exact existing cascade order.
- Lazy-loaded `AuthModal.jsx` so the large authentication UI is not part of the initial public landing JavaScript path.
- Added an accessible, motion-safe Garden Gate loading fallback for the rare moment when the auth chunk is still arriving.
- Removed a duplicated hero compositor CSS-variable write.
- Added release regression coverage for dead-style removal, landing ownership, and auth chunking.

## Intent

Florivow 1.63 addressed readability and production media weight. 1.64 makes the remaining codebase easier to reason about and reduces unnecessary initial JavaScript work while keeping behavior and visual composition stable.
