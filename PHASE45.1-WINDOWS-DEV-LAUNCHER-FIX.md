# Phase 45.1 — Windows development launcher fix

## Problem

Recent Node.js security releases reject spawning `.cmd` and `.bat` files directly on Windows unless a shell is explicitly enabled. The old development launcher spawned `npm.cmd`, which caused `Error: spawn EINVAL` on Node.js 24.

## Fix

- The launcher now starts the API and Vite CLI with the current Node executable.
- No Windows command file is spawned.
- Windows shutdown uses `taskkill.exe` to close Vite and its child processes cleanly.
- The project explicitly approves the pinned `esbuild@0.21.5` install script for npm's `allowScripts` policy.

## Run

```bash
npm install
npm run dev
```

Frontend: `http://localhost:5173`

API: `http://localhost:8787` unless changed in `.env`.

## Manual fallback

The services can always be run in separate terminals:

```bash
npm run dev:server
```

```bash
npm run dev:client
```
