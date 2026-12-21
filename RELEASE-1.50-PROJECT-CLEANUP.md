# Florivow 1.50 — Project Cleanup

Release 1.50 focuses on reliability and consistency rather than adding another isolated visual patch.

## Activity imagery

- Added `src/activityVisuals.js` as the single source of truth for running, walking, strength, stretching, coding, reading, meditation, journaling, hydration, and sleep artwork.
- Today, Habits, starter data, and saved records now use the same resolver.
- Stable activity IDs repair old demo records that still point to lotus, sunflower, basil, lavender, or other botanical catalogue images.
- Custom data URLs, blob URLs, and remote images are preserved.
- Removed the unused duplicate `src/assets/activities` atlas and duplicate activity images.

## Garden navigation

- My Garden now renders the ecosystem tabs in normal document flow, before the scene body.
- My Garden, Seed Bank, and Harvest share the same full-width segmented navigation geometry.
- The garden scene and status panel no longer squeeze or overlap the tabs.

## State reliability

- `useLocalStorage` now keeps a stable setter for each scoped key.
- No-op state updates return the existing state object instead of triggering another write.
- Activity-image migration is idempotent, so it can safely repair old browser data without render loops.

## Development startup

- `npm run dev` checks whether port 8787 is free.
- If a Florivow API is already running, it is reused.
- If another process owns the port, the launcher selects a free port from the next available range.
- Vite receives the selected API port automatically.
- Direct API startup now prints a clear `EADDRINUSE` message instead of an unhandled Node error.

## Cleanup and performance

- Removed unused `HabitAccordion.jsx` and `ProgressSteps.jsx` components.
- Removed the duplicate 2.4 MB activity atlas and duplicate activity-image directory.
- Added final release-owned responsive rules rather than modifying the behavior of historical phase styles.
- Added `content-visibility` to large off-screen seed and collection cards.
- Re-encoded the landing story videos at the same dimensions, duration, and 24 fps with fast-start metadata, reducing their combined size from about 32 MB to about 14 MB.
- Kept touch interactions GPU-friendly and reduced-motion safe.

## Verification

- 198 automated tests pass.
- Project audit passes.
- Local imports, JSX button types, server syntax, CSS integrity, and non-video public-asset sizes were checked.

The production lint/build pipeline still requires `npm install`. Run `npm run verify` after installing dependencies on the target computer.
