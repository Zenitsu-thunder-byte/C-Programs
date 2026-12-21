import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { canRestoreCachedCloudSession, isExpiredCloudSessionError } from '../src/offlineSession.js';

const read = relative => readFile(new URL(`../${relative}`, import.meta.url), 'utf8');

const cachedSession = {
  cloud: true,
  accountId: 'account-1',
  expiresAt: Date.parse('2026-09-01T00:00:00Z'),
};

test('Phase 77 keeps a still-valid cloud garden available when the network disappears', () => {
  const now = Date.parse('2026-08-03T12:00:00Z');
  assert.equal(canRestoreCachedCloudSession({ session: cachedSession, error: { code: 'CLOUD_UNREACHABLE' }, online: true, now }), true);
  assert.equal(canRestoreCachedCloudSession({ session: cachedSession, error: {}, online: false, now }), true);
  assert.equal(canRestoreCachedCloudSession({ session: { ...cachedSession, expiresAt: now - 1 }, error: { code: 'CLOUD_UNREACHABLE' }, online: false, now }), false);
  assert.equal(canRestoreCachedCloudSession({ session: { ...cachedSession, cloud: false }, error: { code: 'CLOUD_UNREACHABLE' }, online: false, now }), false);
});

test('expired secure sessions are distinguished from temporary connection failures', () => {
  assert.equal(isExpiredCloudSessionError({ status: 401 }), true);
  assert.equal(isExpiredCloudSessionError({ code: 'AUTH_REQUIRED' }), true);
  assert.equal(isExpiredCloudSessionError({ code: 'CLOUD_UNREACHABLE' }), false);
});

test('the service worker caches the essential shell but bypasses APIs and large films', async () => {
  const worker = await read('public/sw.js');
  assert.match(worker, /florivow-shell-\$\{CACHE_VERSION\}/);
  assert.match(worker, /NAVIGATION_TIMEOUT_MS = 4500/);
  assert.match(worker, /discoverBuiltAssets/);
  assert.match(worker, /url\.pathname\.startsWith\('\/api\/'\)/);
  assert.match(worker, /\\\.\(mp4\|webm\)/);
  assert.match(worker, /SKIP_WAITING/);
  assert.match(worker, /fonts\.googleapis\.com/);
  assert.doesNotMatch(worker.match(/const APP_SHELL = \[([\s\S]*?)\];/)?.[1] || '', /\.(?:mp4|webm)(?:['"]|$)/i);
});

test('update, offline, and reconnect states are visible without blocking the app', async () => {
  const [pwa, notice, css, banner, app] = await Promise.all([
    read('src/pwa.js'),
    read('src/components/AppReliabilityNotice.jsx'),
    read('src/styles/pwa-reliability.css'),
    read('src/components/DataSafetyBanner.jsx'),
    read('src/App.jsx'),
  ]);
  assert.match(pwa, /florivow:pwa-update-ready/);
  assert.match(pwa, /activateFlorivowUpdate/);
  assert.match(notice, /You’re offline, but your saved garden still works/);
  assert.match(notice, /Back online/);
  assert.match(notice, /Update now/);
  assert.match(css, /Phase 77 — dependable offline and update feedback/);
  assert.match(banner, /Update Florivow/);
  assert.match(app, /offlineRestored: true/);
  assert.match(app, /florivow:cloud-session-expired/);
});
