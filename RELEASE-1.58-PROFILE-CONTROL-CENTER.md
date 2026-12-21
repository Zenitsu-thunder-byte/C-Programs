# Florivow 1.58 — Profile Control Center

Release 1.58 makes Profile feel like part of the living Garden instead of a disconnected settings page.

## Garden identity

- Profile now receives the same canonical Garden game state used by Garden and Progress.
- The identity hero shows the current Garden level, title, total XP, next unlock, and exact level progress.
- A new growing-story card surfaces saved waterings, collected items, discovered species, and daily Garden streak.
- Direct actions open the playable Garden or the full Growth Journal.

## Achievement shelf

- The six Garden achievements now come from one shared definition instead of being trapped inside the Garden page.
- Profile shows every achievement as an earned or locked tile.
- Locked tiles state their real requirement; earned tiles remain clearly marked.
- Garden continues to own achievement awarding, so the overview never creates rewards by itself.

## Tile-based settings

- Replaced the horizontal pill selector with four descriptive tiles: Overview, Preferences, Connections, and Data & Privacy.
- Each tile explains what is inside before it is opened.
- Preferences now include an at-a-glance count of active experience settings.
- Account actions are grouped separately from Garden progression and personal preferences.

## Accessibility and responsive behavior

- The section menu is now a real tab interface with `aria-selected`, labelled panels, and roving keyboard focus.
- Arrow keys, Home, and End move between sections.
- Account, preference, connection, backup, privacy, and navigation controls meet a 44px minimum target.
- Desktop tiles collapse to a 2×2 menu on tablet and a compact 2×2 menu on phones.
- Garden statistics and achievements reorganise without horizontal scrolling.
- Focus rings and reduced-motion rules are explicit.

## Preserved behavior

- Profile editing, avatar compression, notification permission checks, preference persistence, fitness previews, secure password changes, recovery-key rotation, backups, restoration previews, privacy, and account deletion remain intact.
- The release 1.57 Growth Journal, release 1.56 Today-to-Garden loop, Garden action dock, Seed Bank gallery, plant artwork, and landing media remain unchanged.

## Verification

Run `npm run verify` to execute linting, all tests, the project audit, and the production build.
