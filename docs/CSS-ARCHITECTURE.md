# Florivow CSS architecture

`src/styles/authenticated.css` is the only authenticated-workspace stylesheet imported by React. It is an ordered manifest, not a place for feature rules.

## Ownership

- `dashboard-shell.css` owns navigation, the app frame, and workspace layout.
- `dashboard-today.css` owns Today.
- `dashboard-habits.css` owns Habits.
- `dashboard-progress-profile.css` owns Progress and Profile.
- `dashboard-garden-fitness.css` owns shared Seed Bank, Harvest, Garden-commerce, and fitness structures.
- `garden/` owns Garden artwork, plots, actions, responsive behavior, and interactions.
- `workspace-components.css` owns reusable workspace cards, drawers, metrics, empty states, and the consolidated Phase 88 page-structure rules.
- `phase75-accessibility.css` owns shared accessibility preferences and fallbacks.
- `release-159-mobile-accessibility.css` remains the final safety gate.

## 1.61 compatibility bridges

Florivow accumulated release-order patch files during rapid iteration. Version 1.61 starts retiring them without changing the approved UI.

- `garden/garden-refinements.css` preserves the completed Garden 89–92 sequence in one Garden-owned bridge.
- `authenticated-refinements.css` preserves authenticated rules from phases 93–100 while intentionally excluding rules scoped only to `.lumora-landing`. Landing still imports its original phase sources directly.
- `workspace-final.css` preserves the 1.49–1.58 workspace layout chain in exact cascade order while those rules are progressively moved into domain owners.
- Historical phase files remain in the repository for landing imports, regression history, and staged migration, but they are no longer individual authenticated-manifest entries.

These bridge files are migration boundaries, **not destinations for new feature CSS**. New work belongs in the primary owner above.

## Cascade rules

1. Keep the manifest order stable unless a visual regression test proves a reordering is safe.
2. Import a stylesheet only once.
3. Do not add CSS imports directly to `AuthenticatedApp.jsx`.
4. Avoid `!important`; the CSS budget is now locked to the reduced 1.61 baseline.
5. Do not reintroduce historical phase files into the authenticated manifest.
6. Use component-specific selectors. Broad selectors such as `.lumora-card` must not define specialized Harvest or Garden layouts.
7. Landing-only selectors must stay out of authenticated compatibility bridges.

## Current debt gate

The 1.61 pass reduces the authenticated manifest from **41 to 28 modules** and the audited `!important` baseline from **1297 to 1100**. The budget also tightens source line and byte limits so future releases cannot silently restore the removed debt.

Run `npm run css:audit` after CSS changes. The full `npm run verify` command includes this gate.
