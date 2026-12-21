# Florivow Phase 9 — Component Refactor

This phase reorganizes the two largest application entry components without changing their visual design, routes, CSS class names, authentication model, local-storage schema, or reward behavior.

## Landing architecture

`src/components/LandingPage.jsx` now coordinates only top-level landing state and composition.

- `components/landing/AuthModal.jsx` — local account creation, sign-in, validation, data reset, and dialog accessibility
- `components/landing/GrowthHero.jsx` — cinematic video story and scroll scrubbing
- `components/landing/LandingSections.jsx` — belief, process, return, system, feature, FAQ, and stats sections
- `components/landing/LandingChrome.jsx` — opening reveal, public header, mobile CTA, footer, and navigation overlay
- `components/landing/landingData.js` — static landing content and interaction helpers
- `components/landing/LogoMark.jsx` — shared Florivow brand mark
- `hooks/useLandingExperience.js` — loader lifecycle, scroll locking, reveal observer, and local clock

`LandingPage.jsx` changed from 1,841 lines to 139 lines.

## Dashboard architecture

`src/AuthenticatedApp.jsx` now focuses on authenticated state, rewards, persistence, and route composition.

- `components/dashboard/routes.jsx` — lazy routes, navigation metadata, route maps, and prefetching
- `components/dashboard/DashboardShell.jsx` — desktop sidebar and mobile navigation
- `components/dashboard/DashboardLoadingFallback.jsx` — shared lazy-route loading state
- `components/dashboard/sessionData.js` — clean/demo account defaults and namespace initialization
- `components/dashboard/documentScroll.js` — route scroll reset utility

`AuthenticatedApp.jsx` changed from 529 lines to 307 lines.

## Small runtime improvement

Both public and dashboard clocks now update at minute boundaries rather than rerendering every second, because the interface only displays hours and minutes.

## Validation

- `npm test`: 19/19 tests passed
- `npm run audit`: passed
- JSX syntax parser: passed for all source files
- All relative imports resolve
