import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const read = path => fs.readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('frontend uses secure cloud auth and hydrates before entering the dashboard', () => {
  const authModal = read('src/components/landing/AuthModal.jsx');
  const app = read('src/App.jsx');
  const auth = read('src/auth.js');

  assert.match(authModal, /registerCloudAccount/);
  assert.match(authModal, /loginCloudAccount/);
  assert.match(authModal, /hydrateCloudGarden/);
  assert.match(app, /refreshCloudAccountSession/);
  assert.match(app, /Restoring your encrypted cloud session/);
  assert.match(auth, /storeCloudSession/);
  assert.match(auth, /cloud:\s*true/);
});

test('dashboard sync is revision protected and preserves conflict copies', () => {
  const authenticatedApp = read('src/AuthenticatedApp.jsx');
  const cloudSync = read('src/cloudSync.js');
  const cloudGarden = read('src/cloudGarden.js');
  const serviceWorker = read('public/sw.js');

  assert.match(authenticatedApp, /expectedRevision:cloudRevisionRef\.current/);
  assert.match(authenticatedApp, /REVISION_CONFLICT/);
  assert.match(authenticatedApp, /storeCloudConflict/);
  assert.match(cloudSync, /If-Match/);
  assert.match(cloudSync, /X-CSRF-Token/);
  assert.match(cloudGarden, /cloud-sync-conflict/);
  assert.match(serviceWorker, /url\.pathname\.startsWith\('\/api\/'\)/);
});

test('development command starts both the API and Vite without extra runtime dependencies', () => {
  const packageJson = JSON.parse(read('package.json'));
  const devScript = read('scripts/dev.mjs');
  assert.equal(packageJson.scripts.dev, 'node scripts/dev.mjs');
  assert.equal(packageJson.scripts['dev:server'], 'node server/index.mjs');
  assert.match(devScript, /server\/index\.mjs/);
  assert.match(devScript, /node_modules\/vite\/bin\/vite\.js/);
  assert.match(devScript, /spawn\(process\.execPath/);
  assert.doesNotMatch(devScript, /npm\.cmd/);
});
