# Phase 2 — URL Routing and Mobile Navigation

## What changed

- Added React Router and wrapped the app in `BrowserRouter`.
- Replaced the old in-memory `page` state with browser URLs.
- Added these protected routes:
  - `/today`
  - `/garden`
  - `/habits`
  - `/plant`
  - `/harvest`
  - `/fitness`
  - `/progress`
  - `/profile`
  - `/run`
- Refreshing a protected page now keeps the user on that page when the session is valid.
- Browser Back and Forward now navigate through app pages.
- Signed-out visitors are redirected to `/`.
- Unknown authenticated routes are replaced with `/today`.
- Logout replaces the protected history entry with the landing page.
- Direct links requested before login are restored after successful authentication.
- Page titles now update from the active route.

## Mobile navigation

- Replaced the crowded six-item bottom bar with five equal columns:
  - Today
  - Garden
  - Habits
  - Progress
  - More
- The More sheet contains Fitness Sync, Plant, Harvest, and Profile.
- The More sheet also shows the active account and a logout control.
- Added Escape-key closing, backdrop closing, body scroll locking, safe-area padding, active-route styling, and accessible navigation labels.

## Deployment note

`BrowserRouter` needs the host to send unknown routes to `index.html`.

- Netlify fallback: `public/_redirects`
- Vercel fallback: `vercel.json`
- Vite development server already handles these routes locally.

## Run

```bash
npm install
npm run dev
```
