# Florivow 1.61 — CSS ownership cleanup, pass 1

This release starts the architecture cleanup before the next Garden redesign. It intentionally preserves the approved 1.60.6 visual cascade while removing historical release-order imports from authenticated routes.

## What changed

- Reduced the authenticated CSS manifest from **41 imports to 28**.
- Reduced the authenticated `!important` baseline from **1297 to 1100**.
- Moved Phase 88 page-structure rules into `workspace-components.css`.
- Consolidated Garden phases 89–92 into `garden/garden-refinements.css` in their original order.
- Consolidated authenticated phases 93–100 into `authenticated-refinements.css`.
- Removed rules scoped exclusively to `.lumora-landing` from authenticated CSS; the landing page still imports the original phase files itself.
- Consolidated the 1.49–1.58 final workspace chain into `workspace-final.css` while preserving exact source order.
- Pruned declarations inside compatibility bridges that were already superseded later by the exact same selector/property cascade.
- Tightened the CSS budget so the removed debt cannot be reintroduced accidentally.
- Updated architecture regression tests to verify ownership boundaries instead of historical phase import order.

## Intentionally unchanged

- No React component behavior changed.
- No Garden state, rewards, timers, authentication, cloud sync, or routing logic changed.
- Landing keeps its direct phase imports because those rules are still part of the public visual system.
- Historical CSS files remain in the repository during staged migration.

## Next ownership pass

The largest remaining migration target is `workspace-final.css`, especially the former Phase 105 rules. The next cleanup can extract Today, Habits, Garden, Seed Bank/Harvest, Progress, and Profile sections into their permanent domain owners after screenshot regression coverage is in place.
