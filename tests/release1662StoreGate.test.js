import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const read = file => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('phase 3 provides public privacy, terms and outside-app deletion resources', () => {
  const footer = read('src/components/landing/LandingChrome.jsx');
  const profile = read('src/components/ProgressProfilePages.jsx');
  assert.match(footer, /href="\/privacy\.html"/);
  assert.match(footer, /href="\/account-deletion\.html"/);
  assert.match(footer, /href="\/terms\.html"/);
  assert.match(profile, /openLegalDocument\('privacy'\)/);
  assert.match(profile, /openLegalDocument\('deletion'\)/);
  assert.ok(fs.existsSync(new URL('../public/privacy.html', import.meta.url)));
  assert.ok(fs.existsSync(new URL('../public/account-deletion.html', import.meta.url)));
});

test('phase 3 hardens account deletion and native cookie policy', () => {
  const database = read('server/database.mjs');
  const app = read('server/app.mjs');
  const security = read('server/security.mjs');
  const config = read('server/config.mjs');
  assert.match(database, /deleteAuditByAccount/);
  assert.match(app, /deleteAuditByAccount\.run\(account\.id\)/);
  assert.match(security, /sameSite = 'Lax'/);
  assert.match(config, /SESSION_COOKIE_SAMESITE/);
  assert.match(config, /environment === 'production' \? 'None' : 'Lax'/);
});

test('phase 3 release tooling locks v1.0 Android identity and signing workflow', () => {
  const pkg = JSON.parse(read('package.json'));
  const releaseConfig = read('scripts/android-release-config.mjs');
  const releaseCheck = read('scripts/store-release-check.mjs');
  const envExample = read('.env.production.example');
  assert.equal(pkg.version, '1.66.3');
  assert.equal(pkg.scripts['release:bundle'], 'npm run release:prepare && npm run android:sync && npm run android:release-config && npm run android:bundle:release');
  assert.match(releaseConfig, /versionCode/);
  assert.match(releaseConfig, /keystore\.properties/);
  assert.match(releaseCheck, /com\.florivow\.app/);
  assert.match(envExample, /https:\/\/localhost/);
  assert.match(envExample, /SESSION_COOKIE_SAMESITE=None/);
});
