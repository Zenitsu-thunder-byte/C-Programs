# Florivow v1.0 — Google Play Console Checklist

Release identity:
- App name: Florivow
- Package: `com.florivow.app`
- Initial store version: `1.0.0`
- Initial Android `versionCode`: `1`
- Recommended category: Productivity (review this choice in Play Console before submission)
- Release artifact: signed Android App Bundle (`.aab`)

## 1. Account and testing gate

- [ ] Google Play developer identity/verification is complete.
- [ ] If this is a newly created personal developer account subject to Google’s production-access test, create a closed test and keep at least 12 testers opted in continuously for at least 14 days before applying for production access.
- [ ] Run an internal test first for quick device/install checks.
- [ ] Add reviewer access instructions. Florivow’s Demo Garden can help review, but also provide a working cloud test account if cloud-only behavior needs review.

Official references:
- Play testing requirements: https://support.google.com/googleplay/android-developer/answer/14151465
- Test tracks: https://support.google.com/googleplay/android-developer/answer/9845334

## 2. Production infrastructure

- [ ] Deploy the Florivow API behind HTTPS.
- [ ] Create `.env.production.local` from `.env.production.example` on the deployment environment.
- [ ] Set the exact website origin and `https://localhost` in `CLIENT_ORIGIN` for the Capacitor WebView.
- [ ] Keep `SESSION_COOKIE_SAMESITE=None` and production Secure cookies enabled.
- [ ] Use a persistent database volume; do not deploy SQLite into an ephemeral filesystem.
- [ ] Configure infrastructure backups and verify restore separately from the app’s user backup feature.
- [ ] Run `npm run release:check:online` once the API and legal pages are publicly reachable.

## 3. Legal and account deletion

- [ ] Copy `release/release-config.local.json.example` to `release/release-config.local.json` and fill your real operator name, support email, public site, and production API URL.
- [ ] Run `npm run legal:build`.
- [ ] Publish `/privacy.html`, `/terms.html`, and `/account-deletion.html` on the public Florivow website.
- [ ] Verify the account-deletion URL works without installing or opening the app.
- [ ] Verify in-app deletion at Profile → Data & Privacy removes the cloud account and signs the user out.
- [ ] Keep the support inbox monitored for outside-the-app deletion requests.

Official references:
- Developer Program Policy / account deletion: https://support.google.com/googleplay/android-developer/answer/17105854
- Data Safety: https://support.google.com/googleplay/android-developer/answer/10787469

## 4. Data Safety form

- [ ] Review `DATA-SAFETY-DRAFT.md` against the exact production build and hosting providers.
- [ ] Disclose account name/email if cloud accounts are enabled.
- [ ] Disclose synced habit/garden/progress data according to the Play data categories that apply.
- [ ] Review whether derived fitness workout information maps to Health & Fitness data in the current Play form.
- [ ] Confirm raw GPS coordinates are not transmitted to the Florivow API before stating that precise location is not collected.
- [ ] Include every third-party SDK/service actually present in the submitted build.
- [ ] Confirm data is encrypted in transit (HTTPS).
- [ ] Confirm users can request deletion.

## 5. Android release identity and signing

- [ ] Install Android Studio/JDK and run `npm run android:doctor`.
- [ ] Run `npm run android:bootstrap`.
- [ ] Run `npm run android:assets` and visually inspect launcher/splash assets on a real device.
- [ ] Run `npm run android:keystore` once to create the Play upload key.
- [ ] Back up the `.jks` file and passwords outside the development laptop.
- [ ] Copy `release/keystore.properties.example` to `android/keystore.properties` and fill the passwords.
- [ ] Run `npm run android:release-config`.
- [ ] Verify target SDK is 36.
- [ ] Enroll in Play App Signing when creating the Play app/release.

Official references:
- Android app versioning: https://developer.android.com/studio/publish/versioning
- Release/signing: https://developer.android.com/build/build-for-release
- Upload to Play Console / Play App Signing: https://developer.android.com/studio/publish/upload-bundle

## 6. Real-device release test

- [ ] Complete every P0 scenario in `REAL-DEVICE-TEST-MATRIX.md`.
- [ ] Test at least one lower/mid-range Android device, not only an emulator.
- [ ] Test a small phone and a tall phone.
- [ ] Test with navigation gestures and three-button navigation if available.
- [ ] Test denied location permission and granted precise location.
- [ ] Test airplane/offline mode, API outage, resume after backgrounding, force-stop/relaunch, and device rotation.
- [ ] Create, log in, log out, recover password, rotate recovery key, export backup, restore backup, and delete an account in the release build.

## 7. Store listing

- [ ] App icon: 512 × 512 Play listing icon.
- [ ] Feature graphic: 1024 × 500.
- [ ] Phone screenshots from the real release build. Show Today, Garden, Progress, and the product onboarding; do not use the marketing landing page as an app screenshot.
- [ ] Short description (≤80 characters).
- [ ] Full description.
- [ ] Support email.
- [ ] Privacy-policy URL.
- [ ] Account-deletion URL in the required Play Console field.
- [ ] Content rating questionnaire.
- [ ] Target audience declaration.
- [ ] Ads declaration: answer based on the exact build (current source contains no advertising SDK).
- [ ] App access/reviewer instructions.

## 8. Build and upload

Run:

```bash
npm install
npm run release:prepare
npm run release:check:online
npm run release:bundle
```

The expected AAB is under:

`android/app/build/outputs/bundle/release/`

Before upload, verify the bundle is signed, versionCode is unique, versionName is correct, package ID is `com.florivow.app`, and the release build points only to the production HTTPS API.

## 9. Freeze rule

After the closed-test build starts, do not redesign the interface. Fix release-blocking bugs, crashes, security/privacy errors, inaccessible text, and broken flows only. Feature work belongs in 1.1.
