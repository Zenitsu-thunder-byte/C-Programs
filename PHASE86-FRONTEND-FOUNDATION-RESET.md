# Phase 86 — Frontend Foundation Reset

## Foundation
- Consolidated the active Phase 79–85 authenticated visual layers into `src/styles/authenticated-foundation.css`.
- Removed the six historical CSS fragments from the active source tree.
- Added shared surface, spacing, radius, shadow, typography, sidebar, and contrast tokens.

## Reliability
- Service-worker cache names now use the package version supplied by Vite.
- Local development unregisters old Florivow workers and clears stale Florivow caches.

## Responsive shell
- Mobile navigation remains below 1024px.
- 1024–1279px uses a compact sidebar rail.
- 1280px and above uses the full sidebar, with the user-controlled collapsed state preserved.

## Rewards and accessibility
- Removed the floating Rewards trigger from every viewport.
- Added Rewards to the desktop sidebar and mobile bottom navigation.
- Raised tiny interface labels to a readable minimum, strengthened muted text contrast, limited blur to headers/dialogs, and restored visible scroll cues.
