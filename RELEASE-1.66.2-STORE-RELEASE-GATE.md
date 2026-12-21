# Florivow 1.66.2 — Phase 3 Store Release Gate

Phase 3 freezes v1.0 feature work and adds the release infrastructure needed before Google Play submission.

## Added
- Production/native cookie policy supporting Secure + SameSite=None for the remote Android API session.
- Account deletion now clears account-linked security audit events in addition to the account, sessions and synced garden.
- Public Privacy Policy, Terms and Account Deletion page pipeline.
- Full legal-document links from auth and Profile → Data & Privacy.
- Configurable public/legal URLs for native builds.
- Play upload-key generation helper and Gradle release overlay.
- Store version contract: Android `versionName 1.0.0`, initial `versionCode 1`, package `com.florivow.app`.
- Offline and optional online release gates.
- Play Console checklist, Data Safety working draft, store listing draft, and real-device test matrix.

## Intentional blockers
`npm run release:check` is designed to fail until the developer supplies real production values, generates the Android project, configures the upload key, and publishes non-draft legal pages. This prevents a localhost/placeholder build from being uploaded accidentally.

## Release path
1. Fill `release/release-config.local.json`.
2. Fill `.env.app.local` and `.env.production.local`.
3. Run `npm run legal:build`.
4. Deploy the website/legal pages and API over HTTPS.
5. Generate Android with `npm run android:bootstrap` and native assets with `npm run android:assets`.
6. Generate and securely back up the Play upload key with `npm run android:keystore`.
7. Configure `android/keystore.properties`.
8. Complete the real-device matrix.
9. Run `npm run release:check:online`.
10. Build the signed AAB with `npm run release:bundle`.
