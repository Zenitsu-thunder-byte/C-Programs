# Florivow Android Release Candidate

Florivow's public website and Android app now use different Vite surfaces.

- Website build: `npm run build` -> `dist/` and `public/`
- Android app build: `npm run build:app` -> `dist-app/` and `public-app/`
- Android package ID: `com.florivow.app`
- Native deep-link scheme: `florivow://`

## First Android setup on Windows

1. Install Android Studio and its current Android SDK/JDK requirements.
2. Run `npm install` in the Florivow root.
3. Run `npm run android:bootstrap`.
4. Run `npm run android:assets` once to generate launcher and splash assets from `assets/logo.svg`.
5. Run `npm run android:open` to open the generated `android/` project in Android Studio.
6. Use `npm run android:run` for an attached phone/emulator after Android tooling is ready.

`android:bootstrap` is idempotent: after the first run it syncs the existing Android project rather than replacing it.

## Production API

Copy `.env.app.local.example` to `.env.app.local` and replace the placeholder with the deployed HTTPS API, for example:

`VITE_API_BASE_URL=https://api.your-domain.com/api`

Run `npm run android:check-release` before generating a store bundle. The check intentionally fails while the API is local/placeholder or before `android/` exists.

## Store bundle

`npm run android:bundle:release` invokes Gradle's `bundleRelease` task after the native project exists. Signing credentials are intentionally not stored in this repository. Configure Play signing/your upload keystore before treating the generated AAB as publishable.

## What Phase 2 owns

- Native-only `dist-app` bundle; the cinematic marketing landing page is tree-shaken from app builds.
- Capacitor Android shell contract and bootstrap automation.
- Android back behavior, native lifecycle events, and `florivow://` routing.
- Controlled native splash handoff.
- Modern System Bars/safe-area integration.
- Native HTTP/cookie bridge for the existing cloud API flow.
- Service worker disabled inside the native runtime.

Phase 3 should own final release signing, store metadata/screenshots, production backend URL/domain, privacy/account deletion verification, and real-device acceptance testing.
