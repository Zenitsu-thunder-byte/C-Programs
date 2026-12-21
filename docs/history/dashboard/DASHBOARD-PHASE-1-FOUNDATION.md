# Dashboard Phase 1 — Foundation Upgrade

## Completed

- Unified authenticated-app typography around Inter and IBM Plex Mono.
- Corrected the missing dashboard font references and Instrument Serif fallback.
- Added shared `DashboardTopBar`, `ResourceChip`, `DashboardCard`, `DashboardModal`, and `ToggleSwitch` primitives.
- Migrated Today, Habits, Garden, Progress, Profile, Fitness Sync, Run Tracker, Seed Conservatory, and Harvest to the shared top-bar system.
- Rebuilt the desktop sidebar at a more compact width with an optional collapsed mode saved locally.
- Removed decorative sidebar orbs, heavy shadows, glass effects, and the large workspace watermark.
- Reworked cards into flat white or near-black surfaces with subtle borders and 20–24px radii.
- Increased small dashboard text and low-contrast metadata for laptop readability.
- Standardized inputs, buttons, resource chips, modal surfaces, and keyboard focus rings.
- Calmed hover movement to prevent the dashboard from feeling over-animated.
- Simplified the mobile dock and More panel.
- Added focus trapping, Escape handling, and focus return to the mobile More navigation.

## Validation

- ESLint passes with zero warnings.
- All JSX and JavaScript files parse successfully.
- CSS parses successfully with no syntax errors.
- Production build cannot complete in the container because Rollup's Linux optional binary is unavailable. The project code itself passes lint and syntax validation.
