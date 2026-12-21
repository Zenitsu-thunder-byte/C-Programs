# Phase 45 — Secure cloud backend

## Goal

Replace the browser-only account claim with a working backend foundation while retaining Florivow's fast offline cache and optional local-only mode.

## Added

- Dependency-free Node HTTP API
- Built-in SQLite persistence through `node:sqlite`
- scrypt password hashing
- HttpOnly opaque session cookies
- SameSite and production Secure cookie policy
- CSRF-protected mutations
- Login and registration rate limiting
- Audit-event persistence
- Cloud registration, login, logout, password change, and deletion
- Account-scoped garden documents
- ETag/If-Match optimistic concurrency
- Debounced frontend sync queue
- Cloud hydration before dashboard mounting
- Conflict preservation and two-copy export
- Cloud-aware profile and data-safety interfaces
- Combined frontend/backend development command

## Run

```bash
npm install
npm run dev
```

Open `http://localhost:5173`. The API runs on `http://127.0.0.1:8787` and stores data in `data/florivow.sqlite`.

## Local-only compatibility

```env
VITE_API_BASE_URL=off
```

This keeps the Phase 44 local PBKDF2 account path available for offline demonstrations.

## Verified

- Account registration and duplicate prevention
- Password records do not contain plaintext passwords
- Session restoration returns the correct account identity
- Cookies include HttpOnly and SameSite
- CSRF failures return 403
- Stale revisions return 409 without overwriting data
- Password changes revoke other sessions
- Account deletion requires the current password
- Local garden logic and previous phase tests continue to pass
