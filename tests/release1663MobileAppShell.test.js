import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const read = file => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('1.66.3 gives installed app surfaces dedicated four-destination mobile chrome', () => {
  const shell = read('src/components/dashboard/DashboardShell.jsx');
  const css = read('src/styles/release-159-mobile-accessibility.css');
  assert.match(shell, /function MobileAppBar/);
  assert.match(shell, /mobile-app-bar__rewards/);
  assert.match(shell, /id === 'profile' \? 'You' : label/);
  assert.doesNotMatch(shell, /<span className="mobile-dock-link__label">Rewards<\/span>/);
  assert.match(css, /html\[data-florivow-surface="app"\] \.mobile-app-bar/);
  assert.match(css, /grid-template-columns: repeat\(4,minmax\(0,1fr\)\)/);
});

test('1.66.3 keeps website styling isolated and turns app dialogs into mobile sheets', () => {
  const css = read('src/styles/release-159-mobile-accessibility.css');
  assert.match(css, /data-florivow-surface="app"/);
  assert.match(css, /\.dashboard-modal-backdrop/);
  assert.match(css, /\.garden-modal-backdrop/);
  assert.match(css, /\.workspace-responsive-drawer__backdrop/);
  assert.match(css, /border-radius: 1\.55rem 1\.55rem 0 0/);
  assert.match(css, /garden-one-screen-active \.mobile-app-bar \{ display: none; \}/);
});

test('1.66.3 keeps persistent-session behavior enabled by default', () => {
  const authModal = read('src/components/landing/AuthModal.jsx');
  const auth = read('src/auth.js');
  assert.match(authModal, /useState\(true\)/);
  assert.match(auth, /PERSISTENT_SESSION_MS = 30 \* 24 \* 60 \* 60 \* 1000/);
});
