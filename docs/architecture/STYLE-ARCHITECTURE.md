# Florivow CSS Architecture — Phase 3

The previous `src/index.css` contained 7,312 lines of global, landing, authentication, dashboard, and performance rules. It has been replaced with small ordered modules so future redesigns can be changed without adding another override layer.

## Global entry

- `src/index.css` — Tailwind directives only.
- `src/styles/base.css` — reset, fonts, focus states, reduced-motion foundation.
- `src/styles/loading-states.css` — app and route chunk fallbacks.

These files are imported by `src/main.jsx`.

## Public landing chunk

Imported by `src/components/LandingPage.jsx`:

- `landing-foundation.css` — original public layout and scroll-film structure.
- `landing-editorial.css` — section interactions and readability refinements.
- `landing-design-system.css` — Apple/Savee visual system and responsive overrides.
- `landing-components.css` — full-screen menu and connected week strip.
- `auth.css` — sign-in/sign-up modal and validation states.
- `landing-performance.css` — scroll-film rendering optimizations.

## Authenticated dashboard chunk

Imported only by the lazy `src/AuthenticatedApp.jsx` chunk:

- `dashboard-base.css` — Lumora variables and legacy authenticated foundations.
- `dashboard-shell.css` — sidebar, top bar, shared cards and controls.
- `dashboard-today.css` — Today page.
- `dashboard-habits.css` — habit manager.
- `dashboard-garden-fitness.css` — garden, seed, harvest, fitness and run experiences.
- `dashboard-progress-profile.css` — progress and profile pages.

This keeps approximately 117 KB of dashboard source CSS out of the public landing chunk until authentication.

## Rules for future changes

1. Edit the module that owns the screen; do not append a new global override block.
2. Scope landing rules under `.lumora-landing` and authenticated rules under `.app-shell-lumora` whenever possible.
3. Keep shared tokens in `base.css` or the relevant shell file.
4. Delete replaced declarations instead of preserving outdated redesign layers.
5. Keep import order unchanged unless the cascade is deliberately being redesigned.
