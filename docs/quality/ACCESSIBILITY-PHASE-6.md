# Florivow Phase 6 — Accessibility Cleanup

## Improvements

- Added a reusable `useAccessibleDialog` hook for keyboard-safe dialogs.
- Open dialogs now:
  - move focus inside,
  - keep Tab and Shift+Tab inside,
  - close with Escape,
  - lock background scrolling where appropriate,
  - restore focus to the original trigger.
- Applied the shared behaviour to:
  - landing navigation overlay,
  - Today timer/editor/delete dialogs,
  - Garden seed picker, plant details, and harvest confirmation,
  - Seed Bank detail dialog,
  - Run Tracker finish confirmation,
  - Habits dialogs.
- The landing navigation now marks background content as inert while open.
- Added skip links for the landing page, onboarding, and authenticated dashboard.
- Added visible keyboard focus styles for links, buttons, tabs, switches, and custom focus targets.
- Added explicit `type="button"` or `type="submit"` to every button.
- Added `aria-expanded` and `aria-controls` to the menu trigger.
- Added FAQ region relationships through `aria-controls` and `aria-labelledby`.
- Changed habit status filters to pressed-state filter controls instead of incomplete tab semantics.
- Starter habit choices now expose `aria-pressed`.
- Onboarding progress now exposes progressbar semantics.
- All images retain alt text, and all dialogs retain an accessible name.

## Validation

- 203 buttons checked: all have explicit types.
- 14 dialogs checked: all have `aria-modal` and an accessible name.
- All images checked: all include `alt` text.
- All relative JavaScript, JSX, and CSS imports resolve.
- 15 CSS files passed brace validation.
- 28 JavaScript/JSX files passed static delimiter validation.
- Plain JavaScript modules passed `node --check`.

A full Vite build could not be run in the provided environment because its internal npm registry returned a 404 for `yocto-queue@0.1.0`.
