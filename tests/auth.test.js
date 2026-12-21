import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LOCAL_ACCOUNT_KEY,
  LOCAL_SESSION_KEY,
  authenticateLocalAccount,
  clearSession,
  createPasswordCredential,
  createRecoveryCredential,
  createRecoveryKey,
  createSession,
  getValidSession,
  hashPassword,
  readLocalAccount,
  registerLocalAccount,
  resetLocalPassword,
  sessionIsStillValid,
  verifyLocalAccount,
  verifyPasswordCredential,
} from '../src/auth.js';
import { installBrowserStorage, uninstallBrowserStorage } from './helpers/browserStorage.js';

const NOW = 1_900_000_000_000;

function setup(t) {
  const originalNow = Date.now;
  Date.now = () => NOW;
  const storage = installBrowserStorage();
  t.after(() => {
    Date.now = originalNow;
    uninstallBrowserStorage();
  });
  return storage;
}

test('registration normalizes email and authentication verifies the stored hash', t => {
  setup(t);
  const account = registerLocalAccount({
    name: '  Swaraj  ',
    email: '  SWARAJ@Example.COM ',
    passwordHash: 'hash-123',
  });

  assert.equal(account.name, 'Swaraj');
  assert.equal(account.email, 'swaraj@example.com');
  assert.equal(readLocalAccount().email, 'swaraj@example.com');
  assert.equal(authenticateLocalAccount({ email: 'SWARAJ@example.com', passwordHash: 'hash-123' })?.id, account.id);
  assert.equal(authenticateLocalAccount({ email: 'swaraj@example.com', passwordHash: 'wrong' }), null);
});

test('only one local account can be registered and duplicate errors are specific', t => {
  setup(t);
  registerLocalAccount({ name: 'Swaraj', email: 'swaraj@example.com', passwordHash: 'one' });

  assert.throws(
    () => registerLocalAccount({ name: 'Again', email: 'SWARAJ@example.com', passwordHash: 'two' }),
    error => error.code === 'EMAIL_EXISTS',
  );
  assert.throws(
    () => registerLocalAccount({ name: 'Other', email: 'other@example.com', passwordHash: 'two' }),
    error => error.code === 'DEVICE_ACCOUNT_EXISTS',
  );
});

test('temporary and remembered sessions use the correct browser storage', t => {
  const { localStorage, sessionStorage } = setup(t);
  const account = registerLocalAccount({ name: 'Swaraj', email: 'swaraj@example.com', passwordHash: 'hash' });

  const temporary = createSession(account, { remember: false });
  assert.ok(sessionStorage.getItem(LOCAL_SESSION_KEY));
  assert.equal(localStorage.getItem(LOCAL_SESSION_KEY), null);
  assert.equal(getValidSession()?.id, temporary.id);

  const remembered = createSession(account, { remember: true });
  assert.ok(localStorage.getItem(LOCAL_SESSION_KEY));
  assert.equal(sessionStorage.getItem(LOCAL_SESSION_KEY), null);
  assert.equal(getValidSession()?.id, remembered.id);
});

test('expired or account-mismatched sessions are rejected and removed', t => {
  const { localStorage, sessionStorage } = setup(t);
  const account = registerLocalAccount({ name: 'Swaraj', email: 'swaraj@example.com', passwordHash: 'hash' });
  const session = createSession(account, { remember: false });

  sessionStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify({ ...session, expiresAt: NOW - 1 }));
  assert.equal(getValidSession(), null);
  assert.equal(sessionStorage.getItem(LOCAL_SESSION_KEY), null);

  const mismatched = { ...session, expiresAt: NOW + 1000, accountId: 'different-account' };
  sessionStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(mismatched));
  assert.equal(getValidSession(), null);
  assert.equal(sessionIsStillValid(mismatched), false);
  assert.ok(localStorage.getItem(LOCAL_ACCOUNT_KEY));
});

test('clearSession removes both persistent and temporary sessions', t => {
  const { localStorage, sessionStorage } = setup(t);
  const account = registerLocalAccount({ name: 'Swaraj', email: 'swaraj@example.com', passwordHash: 'hash' });
  createSession(account, { remember: true });
  sessionStorage.setItem(LOCAL_SESSION_KEY, '{"temporary":true}');

  clearSession();
  assert.equal(localStorage.getItem(LOCAL_SESSION_KEY), null);
  assert.equal(sessionStorage.getItem(LOCAL_SESSION_KEY), null);
});


test('new password credentials use salted PBKDF2 and reject the wrong password', async t => {
  setup(t);
  const credential = await createPasswordCredential('GardenPass7');
  assert.equal(credential.algorithm, 'PBKDF2-SHA-256');
  assert.ok(Number(credential.iterations) >= 100_000);
  assert.ok(credential.salt);
  assert.equal(await verifyPasswordCredential('GardenPass7', credential), true);
  assert.equal(await verifyPasswordCredential('WrongPass7', credential), false);

  registerLocalAccount({
    name: 'Swaraj',
    email: 'swaraj@example.com',
    passwordCredential: credential,
  });
  assert.equal((await verifyLocalAccount({ email: 'swaraj@example.com', password: 'GardenPass7' }))?.name, 'Swaraj');
});

test('successful legacy sign-in upgrades the local password record', async t => {
  setup(t);
  const password = 'LegacyPass7';
  registerLocalAccount({
    name: 'Swaraj',
    email: 'swaraj@example.com',
    passwordHash: await hashPassword(password),
  });

  const verified = await verifyLocalAccount({ email: 'swaraj@example.com', password });
  assert.equal(verified?.email, 'swaraj@example.com');
  const upgraded = readLocalAccount();
  assert.equal(upgraded.passwordHash, undefined);
  assert.equal(upgraded.passwordCredential.algorithm, 'PBKDF2-SHA-256');
});


test('local recovery keys reset the password and rotate after use', async t => {
  setup(t);
  const firstKey = createRecoveryKey();
  const recoveryCredential = await createRecoveryCredential(firstKey);
  const passwordCredential = await createPasswordCredential('GardenPass7');
  const account = registerLocalAccount({
    name: 'Swaraj',
    email: 'swaraj@example.com',
    passwordCredential,
    recoveryCredential,
  });
  createSession(account, { remember: true });
  assert.ok(getValidSession());

  await assert.rejects(
    () => resetLocalPassword({
      email: 'swaraj@example.com',
      recoveryKey: 'WRNG-WRNG-WRNG-WRNG-WRNG',
      nextPassword: 'NewGarden8',
      nextRecoveryKey: createRecoveryKey(),
    }),
    error => error.code === 'RECOVERY_INVALID',
  );

  const nextKey = createRecoveryKey();
  await resetLocalPassword({
    email: 'swaraj@example.com',
    recoveryKey: firstKey,
    nextPassword: 'NewGarden8',
    nextRecoveryKey: nextKey,
  });
  assert.equal(await verifyLocalAccount({ email: 'swaraj@example.com', password: 'GardenPass7' }), null);
  assert.equal((await verifyLocalAccount({ email: 'swaraj@example.com', password: 'NewGarden8' }))?.name, 'Swaraj');
  assert.equal(getValidSession(), null, 'password recovery must revoke local browser sessions');

  await assert.rejects(
    () => resetLocalPassword({
      email: 'swaraj@example.com',
      recoveryKey: firstKey,
      nextPassword: 'ThirdGarden9',
      nextRecoveryKey: createRecoveryKey(),
    }),
    error => error.code === 'RECOVERY_INVALID',
  );
});
