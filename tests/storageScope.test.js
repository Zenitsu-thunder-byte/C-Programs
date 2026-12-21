import test from 'node:test';
import assert from 'node:assert/strict';
import { LOCAL_ACCOUNT_KEY, registerLocalAccount, readLocalAccount } from '../src/auth.js';
import {
  DATA_KEYS,
  clearScopedStorage,
  ensureSessionDataInitialized,
  getScopedEntries,
  getScopedStorageKey,
  getSessionDataScope,
  readScopedStorage,
  writeScopedStorage,
} from '../src/storageScope.js';
import { installBrowserStorage, uninstallBrowserStorage } from './helpers/browserStorage.js';

function setup(t) {
  const storage = installBrowserStorage();
  t.after(uninstallBrowserStorage);
  return storage;
}

test('session scopes are stable, sanitized, and isolated', t => {
  setup(t);
  const first = getSessionDataScope({ accountId: 'account/one@example.com' });
  const second = getSessionDataScope({ accountId: 'account-two' });
  assert.equal(first, 'account_one_example.com');
  assert.equal(getSessionDataScope({ demo: true }), 'demo');

  writeScopedStorage(first, DATA_KEYS.coins, 25);
  writeScopedStorage(second, DATA_KEYS.coins, 90);
  assert.equal(readScopedStorage(first, DATA_KEYS.coins, 0), 25);
  assert.equal(readScopedStorage(second, DATA_KEYS.coins, 0), 90);
});

test('new accounts receive clean defaults and namespace metadata', t => {
  const { localStorage } = setup(t);
  const account = registerLocalAccount({ name: 'Swaraj', email: 'swaraj@example.com', passwordHash: 'hash' });
  const session = { accountId: account.id, email: account.email, name: account.name, demo: false };
  const defaults = { [DATA_KEYS.coins]: 0, [DATA_KEYS.habits]: [], [DATA_KEYS.onboardingCompleted]: false };

  ensureSessionDataInitialized(session, defaults);
  const scope = getSessionDataScope(session);
  assert.deepEqual(readScopedStorage(scope, DATA_KEYS.habits, null), []);
  assert.equal(readScopedStorage(scope, DATA_KEYS.onboardingCompleted, null), false);
  assert.ok(localStorage.getItem(getScopedStorageKey(scope, 'namespace-meta')));
  assert.equal(readLocalAccount().dataNamespaceVersion, 1);
});

test('legacy garden data migrates once and skips onboarding', t => {
  const { localStorage } = setup(t);
  const account = registerLocalAccount({ name: 'Swaraj', email: 'swaraj@example.com', passwordHash: 'hash' });
  localStorage.setItem(LOCAL_ACCOUNT_KEY, JSON.stringify({ ...account, dataNamespaceVersion: 0 }));
  localStorage.setItem('vg-coins-v1', '75');
  localStorage.setItem('vg-habits-v3', JSON.stringify([{ id: 'legacy-habit' }]));
  const session = { accountId: account.id, email: account.email, name: account.name, demo: false };

  ensureSessionDataInitialized(session, {
    [DATA_KEYS.coins]: 0,
    [DATA_KEYS.habits]: [],
    [DATA_KEYS.onboardingCompleted]: false,
  });

  const scope = getSessionDataScope(session);
  assert.equal(readScopedStorage(scope, DATA_KEYS.coins, 0), 75);
  assert.deepEqual(readScopedStorage(scope, DATA_KEYS.habits, []), [{ id: 'legacy-habit' }]);
  assert.equal(readScopedStorage(scope, DATA_KEYS.onboardingCompleted, false), true);
});

test('clearing one scope leaves other users untouched', t => {
  setup(t);
  writeScopedStorage('one', DATA_KEYS.coins, 10);
  writeScopedStorage('one', DATA_KEYS.seeds, 2);
  writeScopedStorage('two', DATA_KEYS.coins, 40);

  clearScopedStorage('one');
  assert.deepEqual(getScopedEntries('one'), {});
  assert.equal(readScopedStorage('two', DATA_KEYS.coins, 0), 40);
});
