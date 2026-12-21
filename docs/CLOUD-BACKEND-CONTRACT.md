# Florivow cloud backend contract

Phase 45 implements this contract in `server/`. The frontend uses `/api` during local development and can target a separate HTTPS origin through `VITE_API_BASE_URL`.

## Implemented endpoints

- `GET /health` — unauthenticated health check.
- `POST /v1/auth/register` — validate input, hash the password, create the account, garden document, session, and a one-time recovery key.
- `POST /v1/auth/login` — verify the scrypt record and issue a fresh opaque session.
- `POST /v1/auth/recover` — verify email plus recovery key, replace the password, rotate the key, revoke every session, and clear the cookie.
- `POST /v1/auth/recovery-key` — require a session, CSRF token, and current password, then rotate and return a one-time recovery key.
- `POST /v1/auth/logout` — require CSRF, revoke the server session, and clear the cookie.
- `GET /v1/session` — restore the active account and CSRF token.
- `POST /v1/auth/change-password` — verify the current password, replace the record, and revoke other sessions.
- `DELETE /v1/account` — require CSRF and password confirmation, then cascade-delete the account data.
- `GET /v1/garden` — return the account snapshot and revision/ETag.
- `PUT /v1/garden` — require CSRF and a matching `If-Match` revision.

The server accepts either `/v1/...` directly or `/api/v1/...`, allowing Vite and reverse-proxy deployments to use a same-origin `/api` path.

## Security properties

- Passwords use Node `scrypt` with a random 16-byte salt and a 32-byte derived key.
- Sessions use random 256-bit opaque tokens. Only their SHA-256 hashes are stored in SQLite.
- Cookies are `HttpOnly`, `SameSite=Lax`, and receive `Secure` in production.
- Non-remembered logins use a browser-session cookie and expire server-side after the configured session window.
- Remembered sessions expire after the configured number of days.
- Every state-changing authenticated endpoint checks `X-CSRF-Token` using a constant-time comparison.
- Registration, login, password recovery, recovery-key rotation, and password changes are rate-limited.
- Request bodies and synced garden documents are size-limited and validated.
- CORS credentials are returned only for exact origins listed in `CLIENT_ORIGIN`.
- Audit events store event type and shortened hashes of IP/user-agent values, never passwords, cookies, or garden documents.
- Password changes revoke all other account sessions. Password recovery revokes every account session.
- Recovery keys use 100 bits of cryptographic randomness; only a SHA-256 fingerprint is stored.

## Conflict handling

Each garden document has a monotonically increasing integer revision.

1. `GET /v1/garden` returns the revision in the JSON payload and `ETag` header.
2. `PUT /v1/garden` sends the last read value through `If-Match`.
3. A matching value writes the document and increments the revision.
4. A stale or missing value returns `409 REVISION_CONFLICT` without changing the server document.
5. The client stores the local and remote copies together and exposes a conflict export instead of overwriting either copy.

## Database tables

- `accounts`
- `sessions`
- `garden_documents`
- `audit_events`

Foreign keys cascade sessions and garden documents when an account is deleted.

## Remaining production hardening

- Use PostgreSQL or another shared transactional database for multi-instance deployment.
- Add verified email and optional recovery-key delivery through a trusted mail provider.
- Move reward grants, purchase/sale transactions, and provider/GPS verification into authoritative server endpoints before using the app competitively.
- Add centralized distributed rate limiting when multiple API instances are used.
- Add encrypted backups, operational monitoring, and a formal retention policy.
