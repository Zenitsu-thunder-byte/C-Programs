# Florivow Release Candidate — Next Steps

## What 1.66.0 already does

- Normal browser visit → cinematic Florivow marketing website.
- Installed PWA / native runtime / app build → dedicated Florivow product welcome.
- Returning authenticated user → requested dashboard route, normally Today.
- Signed-out returning app user → final welcome/account screen instead of replaying all intro pages.
- Garden Gate is shared by site and app; auth behavior is not duplicated.

## Test the two surfaces locally

Website:

```bash
npm install
npm run dev
```

Installed/native preview:

```bash
npm run dev:app
```

You can also use `?app=1` on a normal dev URL to force the app surface and `?site=1` to force the marketing surface.

## Before generating Android

Decide the permanent Android application ID. Recommended pattern:

```text
com.florivow.app
```

Do not publish a Play Store build with a temporary application ID.

## Planned Android wrapper phase

After the package ID is confirmed:

1. Add Capacitor 8 core/CLI/Android packages.
2. Set `webDir` to Vite's `dist` output.
3. Build with app mode (`npm run build:app`).
4. Add the Android project and sync the built web bundle.
5. Configure Florivow app icon, adaptive icon, splash screen, theme/status/navigation bars, and deep links.
6. Verify physical-device keyboard, safe areas, Android back behavior, offline launch, auth, Garden, timers, and GPS flows.
7. Configure production HTTPS API URL and remove all localhost assumptions from release builds.
8. Produce a signed Android App Bundle only after the release audit is clean.

## Release freeze rule

From this point forward, avoid new visual redesigns. Fix release-blocking bugs, accessibility issues, data/security problems, or device-specific failures only. New feature ideas should move to post-1.0 releases.
