# Florivow Phase 8 — Automated Testing & Reliability

This phase adds a dependency-free automated test suite using Node's built-in test runner.
No additional npm packages are required for the tests.

## Commands

```bash
npm test
npm run test:watch
npm run audit
npm run check
```

- `npm test` runs the behavioral unit tests.
- `npm run test:watch` reruns tests while files change.
- `npm run audit` checks imports, CSS brace balance, button types, required reliability files, and oversized non-video assets.
- `npm run check` runs both the tests and the project audit.

## Coverage added

- Local account registration, authentication, duplicate protection, and session expiry.
- Persistent versus temporary session storage.
- Per-account storage isolation and legacy-data migration.
- Fitness import validation and anti-cheat boundaries.
- Progress totals, XP, badges, verified workouts, and current-day steps.
- Mission timer creation, checkpoints, pause/resume, day rollover, corrupt storage, and crash restoration.
- Whole-application error recovery for render and lazy-chunk failures.

## Reliability fix

The mission timer engine now captures elapsed time between its last checkpoint and an unexpected app close. Restored running timers are paused safely instead of silently losing those final seconds.
