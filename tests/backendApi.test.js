import assert from 'node:assert/strict';
import test from 'node:test';
import { createFlorivowServer } from '../server/app.mjs';

async function startApi() {
  const app = createFlorivowServer({ databasePath: ':memory:', port: 0, secureCookies: false });
  await new Promise((resolve, reject) => {
    app.server.once('error', reject);
    app.server.listen(0, '127.0.0.1', resolve);
  });
  const address = app.server.address();
  return { app, baseUrl: `http://127.0.0.1:${address.port}/api` };
}

function cookieFrom(response) {
  return String(response.headers.get('set-cookie') || '').split(';')[0];
}

async function json(response) {
  const payload = await response.json();
  return { response, payload };
}

test('secure backend registers, restores, syncs and revokes a cloud account', async t => {
  const { app, baseUrl } = await startApi();
  t.after(() => app.close());

  const registration = await json(await fetch(`${baseUrl}/v1/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Garden Keeper',
      email: 'keeper@example.com',
      password: 'StrongPass1',
      remember: true,
    }),
  }));

  assert.equal(registration.response.status, 201);
  assert.equal(registration.payload.user.email, 'keeper@example.com');
  assert.ok(registration.payload.session.csrfToken);
  const cookie = cookieFrom(registration.response);
  assert.match(cookie, /^florivow_session=/);
  assert.match(registration.response.headers.get('set-cookie'), /HttpOnly/);
  assert.match(registration.response.headers.get('set-cookie'), /SameSite=Lax/);

  const storedAccount = app.database.prepare('SELECT password_record FROM accounts WHERE email = ?').get('keeper@example.com');
  assert.ok(storedAccount.password_record.includes('scrypt'));
  assert.equal(storedAccount.password_record.includes('StrongPass1'), false);

  const restored = await json(await fetch(`${baseUrl}/v1/session`, { headers: { Cookie: cookie } }));
  assert.equal(restored.response.status, 200);
  assert.equal(restored.payload.user.id, registration.payload.user.id);
  assert.equal(restored.payload.session.csrfToken, registration.payload.session.csrfToken);

  const initialGarden = await json(await fetch(`${baseUrl}/v1/garden`, { headers: { Cookie: cookie } }));
  assert.equal(initialGarden.response.status, 200);
  assert.equal(initialGarden.payload.revision, '0');

  const envelope = {
    schemaVersion: 1,
    accountId: registration.payload.user.id,
    data: { 'coins-v1': 15, 'seeds-v1': 2 },
  };
  const savedGarden = await json(await fetch(`${baseUrl}/v1/garden`, {
    method: 'PUT',
    headers: {
      Cookie: cookie,
      'Content-Type': 'application/json',
      'X-CSRF-Token': restored.payload.session.csrfToken,
      'If-Match': '0',
    },
    body: JSON.stringify(envelope),
  }));
  assert.equal(savedGarden.response.status, 200);
  assert.equal(savedGarden.payload.revision, '1');
  assert.deepEqual(savedGarden.payload.data, envelope.data);

  const conflict = await json(await fetch(`${baseUrl}/v1/garden`, {
    method: 'PUT',
    headers: {
      Cookie: cookie,
      'Content-Type': 'application/json',
      'X-CSRF-Token': restored.payload.session.csrfToken,
      'If-Match': '0',
    },
    body: JSON.stringify({ ...envelope, data: { 'coins-v1': 99 } }),
  }));
  assert.equal(conflict.response.status, 409);
  assert.equal(conflict.payload.code, 'REVISION_CONFLICT');

  const rejectedCsrf = await json(await fetch(`${baseUrl}/v1/garden`, {
    method: 'PUT',
    headers: {
      Cookie: cookie,
      'Content-Type': 'application/json',
      'X-CSRF-Token': 'wrong-token',
      'If-Match': '1',
    },
    body: JSON.stringify(envelope),
  }));
  assert.equal(rejectedCsrf.response.status, 403);
  assert.equal(rejectedCsrf.payload.code, 'CSRF_INVALID');

  const logout = await json(await fetch(`${baseUrl}/v1/auth/logout`, {
    method: 'POST',
    headers: { Cookie: cookie, 'X-CSRF-Token': restored.payload.session.csrfToken },
  }));
  assert.equal(logout.response.status, 200);

  const afterLogout = await json(await fetch(`${baseUrl}/v1/session`, { headers: { Cookie: cookie } }));
  assert.equal(afterLogout.response.status, 401);
});

test('backend rejects duplicate accounts and invalid credentials without revealing password details', async t => {
  const { app, baseUrl } = await startApi();
  t.after(() => app.close());
  const body = { name: 'Keeper', email: 'same@example.com', password: 'StrongPass1', remember: false };

  const first = await fetch(`${baseUrl}/v1/auth/register`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  assert.equal(first.status, 201);
  assert.doesNotMatch(first.headers.get('set-cookie'), /Max-Age=/);

  const duplicate = await json(await fetch(`${baseUrl}/v1/auth/register`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  }));
  assert.equal(duplicate.response.status, 409);
  assert.equal(duplicate.payload.code, 'EMAIL_EXISTS');

  const badLogin = await json(await fetch(`${baseUrl}/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: body.email, password: 'WrongPass1', remember: false }),
  }));
  assert.equal(badLogin.response.status, 401);
  assert.equal(badLogin.payload.code, 'INVALID_CREDENTIALS');
  assert.equal(JSON.stringify(badLogin.payload).includes('hash'), false);
});

test('password changes revoke other sessions and cloud deletion requires the password', async t => {
  const { app, baseUrl } = await startApi();
  t.after(() => app.close());
  const credentials = { name: 'Secure Keeper', email: 'secure@example.com', password: 'StrongPass1', remember: true };

  const registered = await json(await fetch(`${baseUrl}/v1/auth/register`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(credentials),
  }));
  const firstCookie = cookieFrom(registered.response);
  const firstCsrf = registered.payload.session.csrfToken;

  const secondLogin = await json(await fetch(`${baseUrl}/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: credentials.email, password: credentials.password, remember: true }),
  }));
  const secondCookie = cookieFrom(secondLogin.response);

  const changed = await json(await fetch(`${baseUrl}/v1/auth/change-password`, {
    method: 'POST',
    headers: { Cookie: firstCookie, 'Content-Type': 'application/json', 'X-CSRF-Token': firstCsrf },
    body: JSON.stringify({ currentPassword: credentials.password, nextPassword: 'NewStrong2' }),
  }));
  assert.equal(changed.response.status, 200);

  const firstStillValid = await fetch(`${baseUrl}/v1/session`, { headers: { Cookie: firstCookie } });
  const secondRevoked = await fetch(`${baseUrl}/v1/session`, { headers: { Cookie: secondCookie } });
  assert.equal(firstStillValid.status, 200);
  assert.equal(secondRevoked.status, 401);

  const oldPasswordLogin = await fetch(`${baseUrl}/v1/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: credentials.email, password: credentials.password }),
  });
  assert.equal(oldPasswordLogin.status, 401);

  const refreshed = await json(firstStillValid);
  const wrongDelete = await fetch(`${baseUrl}/v1/account`, {
    method: 'DELETE',
    headers: { Cookie: firstCookie, 'Content-Type': 'application/json', 'X-CSRF-Token': refreshed.payload.session.csrfToken },
    body: JSON.stringify({ password: 'WrongPass1' }),
  });
  assert.equal(wrongDelete.status, 401);

  const deleted = await fetch(`${baseUrl}/v1/account`, {
    method: 'DELETE',
    headers: { Cookie: firstCookie, 'Content-Type': 'application/json', 'X-CSRF-Token': refreshed.payload.session.csrfToken },
    body: JSON.stringify({ password: 'NewStrong2' }),
  });
  assert.equal(deleted.status, 200);
  assert.equal(app.database.prepare('SELECT COUNT(*) AS total FROM accounts').get().total, 0);
  assert.equal(app.database.prepare('SELECT COUNT(*) AS total FROM audit_events WHERE account_id IS NOT NULL').get().total, 0);
});


test('recovery keys reset cloud passwords, revoke sessions, and rotate after use', async t => {
  const { app, baseUrl } = await startApi();
  t.after(() => app.close());
  const credentials = { name: 'Recovery Keeper', email: 'recover@example.com', password: 'StrongPass1', remember: true };

  const registered = await json(await fetch(`${baseUrl}/v1/auth/register`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(credentials),
  }));
  assert.equal(registered.response.status, 201);
  assert.match(registered.payload.recoveryKey, /^(?:[A-Z0-9]{4}-){4}[A-Z0-9]{4}$/);
  const originalCookie = cookieFrom(registered.response);

  const wrongRecovery = await json(await fetch(`${baseUrl}/v1/auth/recover`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: credentials.email, recoveryKey: 'WRNG-WRNG-WRNG-WRNG-WRNG', nextPassword: 'NewStrong2' }),
  }));
  assert.equal(wrongRecovery.response.status, 401);
  assert.equal(wrongRecovery.payload.code, 'RECOVERY_INVALID');

  const recovered = await json(await fetch(`${baseUrl}/v1/auth/recover`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: credentials.email, recoveryKey: registered.payload.recoveryKey, nextPassword: 'NewStrong2' }),
  }));
  assert.equal(recovered.response.status, 200);
  assert.match(recovered.payload.recoveryKey, /^(?:[A-Z0-9]{4}-){4}[A-Z0-9]{4}$/);
  assert.notEqual(recovered.payload.recoveryKey, registered.payload.recoveryKey);

  const revoked = await fetch(`${baseUrl}/v1/session`, { headers: { Cookie: originalCookie } });
  assert.equal(revoked.status, 401);
  const oldPassword = await fetch(`${baseUrl}/v1/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: credentials.email, password: credentials.password }),
  });
  assert.equal(oldPassword.status, 401);
  const newPassword = await fetch(`${baseUrl}/v1/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: credentials.email, password: 'NewStrong2' }),
  });
  assert.equal(newPassword.status, 200);

  const reusedKey = await fetch(`${baseUrl}/v1/auth/recover`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: credentials.email, recoveryKey: registered.payload.recoveryKey, nextPassword: 'ThirdStrong3' }),
  });
  assert.equal(reusedKey.status, 401);
});


test('production-native sessions use Secure SameSite=None cookies', async t => {
  const app = createFlorivowServer({ databasePath: ':memory:', port: 0, environment: 'production', secureCookies: true, sessionCookieSameSite: 'None' });
  await new Promise((resolve, reject) => {
    app.server.once('error', reject);
    app.server.listen(0, '127.0.0.1', resolve);
  });
  t.after(() => app.close());
  const address = app.server.address();
  const response = await fetch(`http://127.0.0.1:${address.port}/api/v1/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Native Keeper', email: 'native@example.com', password: 'StrongPass1', remember: true }),
  });
  assert.equal(response.status, 201);
  const cookie = response.headers.get('set-cookie');
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /Secure/);
  assert.match(cookie, /SameSite=None/);
});
