# Florivow v1.0 — Real Device Release Matrix

Record device model, Android version, build version, result, and notes for every run.

## P0 — must pass before closed/production release

- [ ] Fresh install opens Florivow App Welcome, not the marketing landing page.
- [ ] Complete the 3-screen app intro; it does not reappear on normal relaunch.
- [ ] Create cloud account; recovery key is shown and can be saved.
- [ ] Force-stop/relaunch restores the remembered cloud session correctly.
- [ ] Sign out and sign back in.
- [ ] Wrong password shows a safe error without losing entered email unnecessarily.
- [ ] Password recovery works with the recovery key.
- [ ] Rotate recovery key; previous key stops working.
- [ ] Today renders without blank horizontal gaps or clipped content.
- [ ] Garden plant → water → grow/harvest actions work and action controls remain visible.
- [ ] Progress/Profile text remains readable in sunlight/high brightness and dark-system mode.
- [ ] Export local backup; restore it and verify expected data returns.
- [ ] Delete a cloud account from Profile; session ends and login no longer works.
- [ ] Open the public account-deletion URL outside the app.
- [ ] Android back closes a modal first, then navigates, then returns to Today/root behavior.
- [ ] `florivow://garden` and `florivow://profile` deep links route correctly after install.
- [ ] App resumes correctly after 5+ minutes backgrounded.
- [ ] Airplane mode shows recoverable offline behavior; no endless spinner.
- [ ] API outage does not destroy local garden cache.
- [ ] API recovery resumes sync without silently overwriting a newer conflict copy.

## P0 — GPS / permission behavior

- [ ] Deny location permission: run tracker explains the requirement and does not award protected completion.
- [ ] Grant precise location: tracker receives signal outdoors.
- [ ] Pause/resume a run.
- [ ] Background/return during a run does not incorrectly count hidden elapsed time.
- [ ] Raw GPS route points are not observed in API requests during a network inspection.
- [ ] Verified completion saves only after the required movement/time conditions are satisfied.

## P1 — device/layout coverage

- [ ] ~360 px wide Android phone.
- [ ] ~412–430 px wide tall Android phone.
- [ ] 60 Hz device.
- [ ] 90/120 Hz device if available.
- [ ] Gesture navigation.
- [ ] Three-button navigation if available.
- [ ] Large system font / display scaling.
- [ ] Reduced motion enabled in Florivow.
- [ ] High contrast / comfortable text options.
- [ ] Portrait rotation/relaunch behavior.
- [ ] Keyboard open on Sign Up, Profile edit, password change, and delete confirmation.

## P1 — production checks

- [ ] No request goes to localhost/127.0.0.1.
- [ ] No mixed HTTP content.
- [ ] Privacy, Terms and Account Deletion links open the production website.
- [ ] Production API health endpoint responds over HTTPS.
- [ ] Release build contains no visible “demo/dev/debug” controls except intentional Demo Garden access.
- [ ] No uncaught console/native crash during a complete 20-minute test session.
- [ ] Store screenshots are captured from this release build, not from desktop browser mocks.
