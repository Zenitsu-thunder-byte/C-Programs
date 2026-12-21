# Florivow v1.0 — Data Safety Working Draft

This is an engineering inventory, not a substitute for completing Google Play’s current Data Safety form. Re-check every answer against the exact production build, API host, analytics/crash SDKs, and any services added after this file was written.

## Current code inventory

### Account information
Cloud mode stores:
- name
- email address
- protected password record (salted scrypt record; not plaintext)
- protected recovery-key fingerprint
- server session records

Purpose: account management, authentication, recovery and cloud sync.

### App activity / user-entered data
Cloud garden sync can include:
- habits and missions
- completion/progress state
- virtual garden, inventory and harvest state
- profile/preferences
- achievements/game progression
- fitness connection preview/settings and saved workout/progress metadata

Purpose: core app functionality and cross-device synchronization.

### Location and fitness
During Florivow GPS verification, precise location samples are processed on-device while a workout is active. The active raw GPS checkpoint is deliberately excluded from the cloud-sync envelope and from portable backups. The current app can sync derived workout/progress information such as distance, duration and verification state.

Before submitting the Data Safety form:
- verify with a release-device/network test that raw latitude/longitude is never transmitted to the API;
- classify any derived workout information using Google Play’s current Health & Fitness definitions;
- if a future Health Connect, Fitbit, Strava or other provider bridge is enabled, redo this inventory before release.

### Security telemetry
The API writes security audit events with one-way hashes derived from request IP and user-agent information. These events are used for abuse/security operations. Phase 3 account deletion removes audit events linked to the deleted account.

### Advertising / analytics
The current v1.0 source does not include an advertising SDK or a third-party behavioral analytics SDK. Hosting/CDN providers may still create infrastructure logs; disclose service-provider processing as required by the current Play form and your privacy policy.

### Sale/sharing
No source feature sells user data. Re-check the Play definition of “sharing” for any production hosting, crash reporting, analytics, fitness provider or other SDK added before submission.

### Security
The release gate requires HTTPS for the production API and public legal URLs. Cloud sessions use HttpOnly cookies and CSRF protection. Native cross-origin sessions use Secure + SameSite=None cookies with an explicit CORS allowlist.

### Deletion
In-app deletion: Profile → Data & Privacy → Delete cloud account and garden.
Outside-app request: public `/account-deletion.html` plus the configured support email.

Cloud deletion removes the account, sessions, synced garden (via foreign-key cascade) and account-linked security audit events; the client clears the scoped local cache after a successful delete.
