# Phase 73 — Trusted authentication

Phase 73 improves the real account experience without making the glass authentication card visually heavy.

## User-facing changes

- **Forgot password** opens an in-card recovery flow.
- New accounts receive a **20-character recovery key** shown only once.
- The key can be copied or downloaded, and the user confirms that it was saved before continuing.
- Successful recovery sets a new password, rotates the recovery key, and signs out existing sessions.
- Profile includes a password-confirmed **Recovery key** action for replacing a lost or exposed key.
- The form reports whether secure sync is online, checking, or unavailable and offers a retry action.
- Sign-in and signup show staged loading feedback instead of appearing frozen.
- Terms and Privacy are readable panels inside the authentication dialog.
- Local-only accounts have an explicit start-over path when both password and recovery key are lost.

## Security design

- Server passwords continue to use salted `scrypt` records.
- Recovery keys contain 100 bits of cryptographic randomness and omit ambiguous characters.
- SQLite stores only a SHA-256 fingerprint of the normalized recovery key.
- Recovery attempts and key rotations are rate-limited.
- Cloud password recovery revokes all sessions and clears the current cookie.
- Local password recovery clears remembered and temporary browser sessions.
- New local credentials require Web Crypto; Florivow no longer creates weak SHA-256-only credentials when secure browser cryptography is unavailable.
- Older local SHA-256 password records remain readable only for compatibility and are upgraded after a successful sign-in.

## Deployment boundary

This self-hosted build uses a recovery key because it does not include an email-delivery provider. Production deployments should add verified email and recovery delivery through a trusted transactional mail service while keeping rate limits, session revocation, and recovery-key rotation.
