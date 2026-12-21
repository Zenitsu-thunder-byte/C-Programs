import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('Phase 66 restores the compact demo-garden action', async () => {
  const [authModal, authCss] = await Promise.all([
    read('src/components/landing/AuthModal.jsx'),
    read('src/styles/auth.css'),
  ]);

  assert.match(authModal, /Continue with demo garden/);
  assert.match(authModal, /onClick=\{useDemo\}/);
  assert.match(authCss, /Phase 66 — Compact demo-garden entry/);
  assert.match(authCss, /\.lumora-landing \.lumora-auth-explore \{[\s\S]*?display: grid !important;/);
});

test('demo sessions show a conversion banner and can open signup automatically', async () => {
  const [shell, app, landing, authenticated] = await Promise.all([
    read('src/components/dashboard/DashboardShell.jsx'),
    read('src/App.jsx'),
    read('src/components/LandingPage.jsx'),
    read('src/AuthenticatedApp.jsx'),
  ]);

  assert.match(shell, /You’re exploring a demo garden/);
  assert.match(shell, /onCreateAccount/);
  assert.match(authenticated, /onRequestAuth\?\.\('signup'\)/);
  assert.match(app, /requestedLandingAuthMode/);
  assert.match(landing, /initialAuthMode/);
});
