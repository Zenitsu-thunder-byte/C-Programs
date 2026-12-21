import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('Phase 73 exposes recovery, service health, legal links, and staged loading', async () => {
  const [modal, css, cloudAuth] = await Promise.all([
    read('src/components/landing/AuthModal.jsx'),
    read('src/styles/auth.css'),
    read('src/cloudAuth.js'),
  ]);
  assert.match(modal, /Forgot password\?/);
  assert.match(modal, /Save your recovery key/);
  assert.match(modal, /checkCloudApiHealth/);
  assert.match(modal, /Terms of use/);
  assert.match(modal, /Privacy overview/);
  assert.match(modal, /Loading your latest garden/);
  assert.match(modal, /I lost both my password and key/);
  assert.match(modal, /data-auth-initial-focus/);
  assert.match(cloudAuth, /recoverCloudAccount/);
  assert.match(css, /Phase 73 — Trusted authentication/);
});

test('recovery key is stored only as a server fingerprint', async () => {
  const [app, database, security] = await Promise.all([
    read('server/app.mjs'),
    read('server/database.mjs'),
    read('server/security.mjs'),
  ]);
  assert.match(database, /recovery_key_hash/);
  assert.match(app, /hashToken\(normalizeRecoveryKey\(recoveryKey\)\)/);
  assert.match(app, /deleteSessionsByAccount/);
  assert.match(security, /createRecoveryKey/);
});

test('new local recovery credentials require secure browser cryptography', async () => {
  const auth = await read('src/auth.js');
  assert.match(auth, /SECURE_RANDOM_UNAVAILABLE/);
  assert.match(auth, /SECURE_CRYPTO_UNAVAILABLE/);
  assert.doesNotMatch(auth, /Math\.random\(\) \* 256/);
  assert.match(auth, /clearSession\(\);\s*return updated;/);
});
