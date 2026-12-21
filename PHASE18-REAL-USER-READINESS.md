# Phase 18 — Real-user readiness foundation

This phase keeps the current prototype honest while preparing it for a future production backend.

## Added

- Salted PBKDF2-SHA-256 password records for newly created local accounts.
- Automatic upgrade of legacy SHA-256 local password records after a valid sign-in.
- Required signup acknowledgement that garden data is stored only on the current device.
- Persistent dashboard data-safety status with online/offline state and one-click safe backup.
- Backup metadata so users can see whether a portable copy has ever been created.
- PWA manifest, icons, install prompt support, and an offline app-shell service worker.
- Service-worker rules that intentionally avoid caching the large MP4 story files.
- An opt-in cloud API configuration and revision-aware sync adapter.
- A documented secure backend contract covering HTTP-only sessions, CSRF, CORS, password hashing, validation, rate limits, and conflict resolution.

## Still intentionally not claimed

- No production backend is bundled.
- Local accounts are not cloud accounts.
- Progress does not synchronize between devices unless a compatible backend is deployed and wired into the authenticated flow.
- Browser notifications remain best-effort and are not server push notifications.
