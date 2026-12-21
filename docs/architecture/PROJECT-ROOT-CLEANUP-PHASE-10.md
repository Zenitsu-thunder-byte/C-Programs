# Florivow Phase 10 — Project-root cleanup

This phase reorganizes documentation and removes unrelated files without changing runtime behavior.

## Changes

- Moved 46 upgrade and implementation notes out of the project root.
- Grouped current documentation under `docs/architecture/` and `docs/quality/`.
- Grouped historical experiments under `docs/history/` by feature area.
- Added `docs/README.md` as the documentation index.
- Replaced the outdated root README with current setup, architecture, security, deployment, and testing guidance.
- Removed the unrelated `calculator.c` file.
- Added a standard `.gitignore` for dependencies, builds, logs, editor files, and local environment files.
- Renamed the npm package metadata from `virtual-garden-habit-tracker` to `florivow`.

No source imports, routes, browser-storage keys, media files, or application behavior were changed.
