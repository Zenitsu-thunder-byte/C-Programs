# Florivow 1.66.1 — Android Native Shell

Phase 2 converts the app-surface work from 1.66.0 into an Android-ready Capacitor 8 contract without packaging the public marketing landing page into the native binary.

## Shipped

- Locked Android application ID: `com.florivow.app`.
- Dedicated `dist-app` + `public-app` native build surface.
- Capacitor 8.5 core/Android/CLI dependencies and official App/Splash plugins.
- Modern System Bars safe-area handling for edge-to-edge Android layouts.
- Native back-button policy: close modal -> browser history -> Today -> minimize.
- `florivow://` deep-link routing contract.
- Native pause/resume events for future timer and sync hardening.
- Manual splash handoff after React paints.
- Capacitor HTTP/Cookies bridge enabled for the existing cloud-account API.
- Service worker stays web/PWA-only.
- Windows-safe Android bootstrap/Gradle scripts.
- Release API environment template and native release checker.
- Source icon/splash artwork under `assets/` for `@capacitor/assets`.

## Important

The generated `android/` Gradle project is intentionally created on the developer machine by `npm run android:bootstrap` after `npm install`. This environment does not have the Android SDK or the newly added npm packages available, so no fake/stale Gradle project is checked into this ZIP.
