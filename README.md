# Florivow 1.60.0

Florivow is a habit and fitness tracker that turns completed routines into a growing virtual garden. Release 1.60.0 consolidates the authenticated visual architecture behind one ordered stylesheet manifest, documents page ownership, isolates Harvest metrics from generic cards, and adds enforceable CSS debt budgets. The approved Garden, Today-to-Garden loop, Seed Bank, Growth Journal, Profile control center, and mobile accessibility gate remain intact.

See `RELEASE-1.60-CSS-CONSOLIDATION.md` for this release, `RELEASE-1.59-MOBILE-ACCESSIBILITY-GATE.md` for the accessibility gate, and `docs/CSS-ARCHITECTURE.md` for stylesheet ownership and cascade rules.


## Quick start

Requirements: **Node.js 22.5 or newer** (Node 24 recommended) and npm.

```bash
npm install
npm run dev
```

`npm run dev` starts both services:

- Frontend: `http://localhost:5173`
- API: normally `http://127.0.0.1:8787`
- SQLite database: `data/florivow.sqlite`

When port 8787 is already occupied, the launcher now checks whether an existing Florivow API can be reused. Otherwise it selects the next free port and configures Vite's `/api` proxy automatically. You no longer need to terminate unrelated processes or edit source files just to start the app.

## Useful commands

```bash
npm run dev          # Start Vite and the Florivow API together
npm run dev:client   # Start only Vite
npm run dev:server   # Start only the API
npm run start        # Start the API for a Node deployment
npm run build        # Create the frontend production build
npm run preview      # Preview the frontend production build
npm run lint         # Run ESLint
npm test             # Run frontend-logic and backend integration tests
npm run css:audit    # Enforce authenticated CSS architecture and debt budgets
npm run audit        # Check project integrity and CSS budgets
npm run check        # Run tests and the project audit
npm run verify       # Lint, test, audit, and build
```

## Current release highlights

- One authenticated CSS entry with 41 explicitly ordered source modules
- Documented ownership for shell, Today, Garden, Progress, Profile, shared components, and accessibility
- Harvest metric layouts scoped to `workspace-metric-card` instead of every generic card
- Enforced budgets for duplicate imports, cascade order, `!important`, line count, and CSS bytes
- Phase 111 regression coverage for the stylesheet architecture
- Visible Tour, Guide, and ambience controls beside the Garden section tiles
- Readable, closable in-meadow Garden guide with Escape-key support
- Real Visual Viewport tracking for browser chrome and software keyboards
- Safe-area-aware workspaces, mobile navigation, drawers, and dialogs
- Focus-trapped shared drawers with trigger restoration and correct dialog attributes
- Route changes focus the page heading before falling back to the workspace
- 44px targets across Garden, Harvest, Collection, drawers, dialogs, and deep-page controls
- Mobile workspace tabs remain a stable three-tile grid instead of a horizontal flow
- Stronger text reflow, narrow-screen stacking, landscape handling, and input zoom protection
- Profile-controlled and OS-level reduced-motion behavior across the final release layer
- Tile-based Profile navigation with full section descriptions instead of a horizontal pill flow
- Canonical Garden level, title, XP progress, waterings, collection, discoveries, and streak on Profile
- Complete Garden achievement shelf with earned and locked requirements
- Clear account session, password, recovery-key, and logout grouping
- At-a-glance preference summary with immediate-save behavior
- Arrow-key, Home, and End navigation across Profile sections
- 44px account, preference, connection, backup, and privacy controls
- Responsive 2×2 section menu, mobile achievement stacking, focus rings, and reduced-motion behavior
- Growth Journal Garden XP card with level path, waterings, harvests, discoveries, and badges
- All-time personal records for strongest day, habit streak, focus session, and verified distance
- Automatic recent-day selection and a readable heatmap intensity legend
- Screen-reader narration for every activity chart bucket
- 44px Progress range, navigation, and Garden action controls
- Mission-completion reward bridge with direct Garden next actions
- Context-aware Collect, Water, Plant, and Open Garden recommendations
- Five editable mission templates covering mindfulness, learning, fitness, wellness, and recovery
- Live mission preview with duration/check-ins, petals, and water rewards
- Clear Start, Resume, and Open running timer states in the Today focus area
- Empty Garden soil artwork reduced from about 1.05 MB to 220 KB with matching transparency and dimensions
- Collectible Seed Bank gallery with substantial plant artwork and rarity treatments
- Sticky search, ownership, sorting, and icon-based category filters
- At-a-glance growth time, yield, cycle XP, difficulty, unlock, price, and ownership details
- Expanded accessible seed detail dialog with clear purchase and planting guidance
- 66 optimized transparent WebP growth assets covering seed, young, and mature stages for all 22 species
- Full-height 4×2 desktop Garden tiles with a responsive 2×4 mobile field
- One contextual bottom action dock instead of overlapping plot popovers
- Readable 12px-or-larger plot metadata and 44px action targets
- Species-specific progression for flowers, herbs, crops, trees, vines, aquatic plants, and fantasy plants
- Mature artwork in locked plot previews and a centered, unclipped plot action card
- One canonical activity-photo system for Today and Habits
- Automatic repair of old saved flower/plant thumbnails without deleting user data
- Custom uploaded and remote habit images remain untouched
- Consistent My Garden, Seed Bank, and Harvest navigation
- Stable scoped local-storage updates with fewer redundant writes
- Safer Windows launcher with occupied-port recovery
- Duplicate activity atlas and dead components removed
- Landing story media reduced from about 32 MB to about 14 MB while preserving resolution, duration, and 24 fps playback
- Final responsive polish for Today, Habits, Garden, Seed Bank, and Collection
- Secure cloud accounts, offline reopening, revision-protected sync, GPS missions, timers, collections, achievements, and garden progression remain intact


## Secure account system

The included API provides:

- SQLite-backed accounts, sessions, garden documents, and security audit events
- Salted server-side `scrypt` password records
- Opaque session tokens stored only in `HttpOnly`, `SameSite=Lax` cookies
- CSRF protection for every authenticated state-changing request
- Login, registration, recovery, and recovery-key rotation rate limits
- Password changes that revoke other active sessions
- One-time recovery keys stored only as SHA-256 fingerprints
- Password recovery that rotates the key and revokes every active session
- Password-confirmed account deletion
- Revision/ETag protected garden synchronization
- Conflict preservation that keeps both the local and remote copy available for export
- Exact-origin credentialed CORS configuration
- Request-body and garden-snapshot size limits

Passwords, session-cookie tokens, and full garden backups are never written to audit logs.

## Offline and sync behaviour

The server is the account source of truth. The dashboard still keeps account-scoped browser data so the UI remains responsive and can reopen offline.

1. Sign-in restores the secure server session.
2. The latest cloud garden hydrates the account-scoped browser cache.
3. Local changes are debounced and uploaded with the last known revision.
4. A stale revision produces a conflict instead of silently overwriting another device.
5. Conflict copies can be downloaded from the data-safety panel.

Active mission timers and unfinished GPS runs remain device-local and are not uploaded in the regular cloud snapshot.

To deliberately run the previous local-only account mode, set:

```env
VITE_API_BASE_URL=off
```

## Environment

Copy `.env.example` to `.env` when customising ports or deployment settings.

```env
VITE_API_BASE_URL=/api
HOST=127.0.0.1
PORT=8787
DATABASE_PATH=./data/florivow.sqlite
CLIENT_ORIGIN=http://localhost:5173,http://127.0.0.1:5173
SESSION_HOURS=12
REMEMBERED_SESSION_DAYS=30
TRUST_PROXY=false
```

Use HTTPS and `NODE_ENV=production` in deployment so the session cookie receives the `Secure` attribute. Keep the API and frontend on the same site when possible, or set `VITE_API_BASE_URL` and `CLIENT_ORIGIN` to their exact deployed origins.

## Current capabilities

- Secure cloud accounts with recovery-key reset and an offline account-scoped cache
- Two-step gentle onboarding with one-habit starts
- Daily missions, persistent timers, counters, and guarded rewards
- Habit tracking with stages, streaks, history, and verification guidance
- Four-space navigation with contextual Today/Habits/Fitness and Garden/Seeds/Harvest workspaces
- Guided Garden tour with focused control highlights, resume-after-Today behaviour, replay, skip, and a delayed first-harvest lesson
- Preview fitness imports plus browser GPS verification for protected run rewards
- Progress analytics, achievements, profile settings, password and recovery-key management, backups, and deletion controls
- Responsive routing, lazy-loaded authenticated pages, keyboard-safe dialogs, and reduced-motion support
- Installable PWA shell with offline reopening and explicit sync/network state
- Responsive cinematic scroll story with optimized desktop and mobile media

## Architecture

```text
server/
  app.mjs              Node HTTP API and route security
  database.mjs         SQLite schema and prepared statements
  security.mjs         scrypt, opaque tokens, cookies, constant-time checks
  validation.mjs       Request and snapshot validation
  rateLimit.mjs        Authentication throttling

src/
  App.jsx               Session restoration and cloud hydration
  AuthenticatedApp.jsx  Dashboard state and revision-protected sync queue
  cloudApi.js           Credentialed API transport and typed errors
  cloudAuth.js          Registration, login, recovery, logout, password, deletion
  cloudGarden.js        Hydration, sync bases, and conflict copies
  cloudSync.js          Revision-aware garden API adapter
  auth.js               Browser session cache and optional local-only accounts
  storageScope.js       Per-account browser-storage namespaces
```

See [`docs/README.md`](docs/README.md), [`docs/CLOUD-BACKEND-CONTRACT.md`](docs/CLOUD-BACKEND-CONTRACT.md), and [`PHASE45-SECURE-CLOUD-BACKEND.md`](PHASE45-SECURE-CLOUD-BACKEND.md).

## Production notes

The SQLite backend is appropriate for local development, demonstrations, and a single persistent Node instance. For horizontally scaled production, replace the database layer with PostgreSQL or another transactional shared database while retaining the endpoint and revision contract.

Gameplay rewards are still calculated by the current client application before the complete garden snapshot is synced. That is acceptable for Florivow as a personal, single-user habit tracker. Before adding leaderboards, trading, shared gardens, multiplayer, or any other competitive feature, move every reward transaction and GPS/provider verification into authoritative server endpoints so the server—not the browser—owns progression.

The frontend can be deployed from `dist/`. The API requires a persistent Node host and writable database volume. A static-only Vercel or Netlify deployment must point `VITE_API_BASE_URL` at a separately deployed API; it cannot persist the included SQLite file by itself.

## Quality checks

```bash
npm run check
npm run build
```

The test suite covers local-account compatibility, backend registration/login/recovery, password and recovery-key hashing, HttpOnly cookies, CSRF rejection, revision conflicts, session revocation, deletion, garden logic, market logic, timers, fitness validation, backups, and storage isolation.

`node_modules`, `dist`, `.env`, and SQLite database files are intentionally excluded from shared ZIP files.


## v1.0 release gate

Florivow 1.66.2 includes a fail-closed Play Store release workflow. Start with `release/store/PLAY-CONSOLE-CHECKLIST.md`. Copy the release/environment examples, generate the legal pages, bootstrap Android, create and back up the Play upload key, complete the real-device matrix, then run `npm run release:check:online` before `npm run release:bundle`. The Android store identity is `com.florivow.app`; the first public version is `1.0.0` with `versionCode` 1.

## Release 1.66.3 — Mobile App Shell
Installed/standalone mobile surfaces now use a dedicated four-destination app shell (Today, Garden, Progress, You), compact app chrome, app-style bottom sheets, and persistent-session-first launch behavior. The browser marketing site and desktop sidebar remain separate. See `RELEASE-1.66.3-MOBILE-APP-SHELL.md`.
