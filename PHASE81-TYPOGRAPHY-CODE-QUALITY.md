# Phase 81 — Code Quality & Asset Optimisation

## Lint and hook correctness

- `no-unused-vars` now uses `ignoreRestSiblings: true`, allowing intentional object-rest field stripping without suppressing real unused-variable errors.
- `AuthenticatedApp.jsx` includes `setStoredDailyReturn` in the daily-return effect dependency list.
- `RunTracker.jsx` includes `rejectedPoints` in the persistence effect dependency list, preventing stale saved snapshots.
- `hooks.js` captures `returnFocusRef.current` inside the effect before cleanup, so focus restoration uses the intended element.
- `npm run verify` remains the complete quality gate: lint, tests, audit, and production build.

## Garden artwork

- All 22 catalog plants are imported as WebP from `src/assets/garden/`.
- Old PNG duplicates were removed from the project.
- Original dimensions and artwork framing were retained while reducing the garden catalog from several megabytes to roughly 412 KB.
- Tests prevent PNG garden imports or duplicate PNG files from returning.

## Production caching

- Vite creates stable chunks for React/router, Framer Motion, and Lucide icons.
- App and page modules remain under normal Rollup chunking to avoid fragmenting small internal modules solely to make the entry chunk appear smaller.

## Repository safety

`.gitignore` protects dependencies, builds, environment files, logs, and SQLite runtime data:

```gitignore
node_modules/
dist/
.env
.env.*
!.env.example
data/*.sqlite
data/*.sqlite-*
*.log
```

## Reward authority limitation

Client-side reward calculation is acceptable for the current personal, single-user product. Before adding leaderboards, trading, shared gardens, multiplayer, or competitive features, reward and fitness-verification transactions must move to authoritative server endpoints.

## Typography retained from the visual pass

- Manrope is the shared interface font for navigation, forms, buttons, cards, and body text.
- Instrument Serif is intentionally limited to hero statements, authentication titles, Garden identity, and major reflective milestones.
- IBM Plex Mono is limited to timers, codes, XP, dates, and compact resource values.
