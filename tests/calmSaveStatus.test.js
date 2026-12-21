import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('Phase 72 replaces the large technical banner with calm user-facing save states', async () => {
  const banner = await read('src/components/DataSafetyBanner.jsx');
  for (const state of ['Saved to cloud', 'Saving…', 'Offline — changes stored safely', 'Action needed — sync conflict', 'Saved on this device']) {
    assert.match(banner, new RegExp(state));
  }
  assert.match(banner, /className="data-save-status-chip"/);
  assert.match(banner, /Data & Privacy/);
  assert.doesNotMatch(banner, /SQLite/);
  assert.doesNotMatch(banner, /HttpOnly/);
  assert.doesNotMatch(banner, /CSRF/);
});

test('backup, install, and conflict recovery remain available without dominating the dashboard', async () => {
  const banner = await read('src/components/DataSafetyBanner.jsx');
  assert.match(banner, /downloadFlorivowExport/);
  assert.match(banner, /downloadConflictCopies/);
  assert.match(banner, /installApp/);
  assert.match(banner, /data-save-status-popover/);
  assert.match(banner, /florivow-profile-tab/);
  assert.match(banner, /onNavigate\?\.\('profile'\)/);
});

test('dashboard route transitions do not reintroduce blur', async () => {
  const app = await read('src/AuthenticatedApp.jsx');
  const routeLine = app.split('\n').find(line => line.includes('dashboard-route-stage')) || '';
  assert.doesNotMatch(routeLine, /filter:/);
});
