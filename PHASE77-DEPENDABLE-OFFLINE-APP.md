# Phase 77 — Dependable Offline App

Florivow now treats unreliable connectivity as a normal daily condition instead of an authentication failure.

## User-facing changes

- A valid cloud session can open its scoped local garden while the account server is temporarily unreachable.
- Offline changes remain in the local account scope and retry when the browser comes online.
- Sync retry pauses while offline, avoiding a wasteful five-second request loop.
- A revoked or expired cloud session is handled separately and returns the user to Sign In.
- Compact global notices explain offline mode, reconnection, first-time offline readiness, and available app updates.
- Waiting service-worker updates are applied only after the user chooses **Update now**, protecting unsaved interaction state.
- The existing save-status popover also exposes install and update actions.

## Service worker strategy

- Network-first navigation with a 4.5-second timeout and cached SPA fallback.
- Build assets are discovered from the production `index.html` during installation.
- Hashed JavaScript/CSS use cache-first loading.
- Garden artwork uses stale-while-revalidate caching with bounded runtime caches.
- Google font files are cached after first use.
- Authenticated `/api/` requests and large landing videos are never cached.

## Validation

Run:

```bash
npm test
npm run audit
```
