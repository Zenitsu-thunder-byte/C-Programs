# Florivow 1.66.0 — Release Candidate: App Surface

This release separates Florivow's public website experience from its installed product experience.

## Browser / marketing surface
- Normal browser visits continue to open the cinematic Florivow landing site.
- LandingPage is now lazy-loaded, so native/app mode does not pay for landing JavaScript/CSS.

## Installed / native surface
Florivow opens directly into a three-screen product welcome on:
- installed standalone PWA sessions,
- Capacitor/native runtimes,
- builds using `VITE_APP_MODE=app` or `VITE_APP_MODE=native`.

Returning authenticated users still skip public entry and open their requested dashboard route.

## First-launch behavior
- Three concise product screens introduce Today, Garden, and Progress.
- Intro completion is remembered locally.
- Returning signed-out users land on the final account action screen rather than replaying the intro.
- Garden Gate remains the single auth implementation; no auth logic was duplicated.

## QA overrides
For local browser testing:
- `?app=1` or `?surface=app` previews installed-app entry.
- `?site=1` or `?surface=web` forces the marketing site.

## Performance ownership
- `LandingPage.jsx` is lazy-loaded by App.
- `AuthModal.jsx` owns `auth.css`; auth CSS is no longer part of the landing manifest.
- App welcome owns `app-entry.css` and is only loaded for app/native surfaces.

## Native-ready baseline
- safe-area inset padding is used on app entry and loading states.
- native runtime detection works with Capacitor when it is added.
- installed PWA detection uses standalone/fullscreen display modes.
- reduced motion is respected throughout first-launch transitions.

## Local commands
- `npm run dev` — normal public website behavior.
- `npm run dev:app` — preview installed/native app behavior in the browser.
- `npm run build` — website production bundle.
- `npm run build:app` — app-surface production bundle for the future Capacitor `webDir`.
