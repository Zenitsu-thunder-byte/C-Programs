# Dashboard Lazy-Loading Upgrade

## What changed

- Moved the complete authenticated experience into `src/AuthenticatedApp.jsx`.
- `src/App.jsx` now loads only the public landing/auth experience at startup.
- The authenticated application is imported with `React.lazy()` only after a valid session exists.
- Opening the sign-in or sign-up dialog preloads the authenticated chunk while the user completes the form.
- Today, Garden, Habits, Fitness Sync, Run Tracker, Progress, Profile, Seed Bank, Harvest, and Onboarding are all lazy-loaded.
- Seed Bank and Harvest were extracted into `src/components/GardenCommercePages.jsx` so they no longer inflate the initial application bundle.
- Navigation links preload their destination on hover or keyboard focus.
- Added accessible route-loading fallbacks and reduced-motion support.

## Measured source dependency change

A static local-import graph comparison showed:

- Before: approximately 4.96 MB across 26 local modules/assets reachable from `App.jsx`.
- After: approximately 102 KB across 5 local modules reachable from the public `App.jsx` entry.

This is a source-graph measurement rather than final minified bundle size, but it confirms that dashboard code and garden image modules are no longer part of the landing-page entry path.

## Validation

- All JavaScript and JSX files passed TypeScript syntax transpilation.
- All local static and dynamic imports resolve to existing files.
- Full `npm run build` could not be executed in the workspace because its internal npm registry returned a 404 for `yocto-queue@0.1.0` during dependency installation.
