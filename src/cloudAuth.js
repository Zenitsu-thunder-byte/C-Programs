import { cloudRequest } from './cloudApi.js';
import { storeCloudSession } from './auth.js';

function toCloudSession(payload, remember, previousSession = null) {
  const user = payload?.user;
  const serverSession = payload?.session;
  if (!user?.id || !serverSession?.expiresAt || !serverSession?.csrfToken) {
    throw new Error('INVALID_CLOUD_SESSION');
  }
  return storeCloudSession({
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  }, {
    id: serverSession.id,
    expiresAt: serverSession.expiresAt,
    csrfToken: serverSession.csrfToken,
  }, {
    remember: Boolean(remember ?? previousSession?.remember),
    cloudRevision: previousSession?.cloudRevision ?? '0',
  });
}

export async function registerCloudAccount({ name, email, password, remember }) {
  const { payload } = await cloudRequest('/v1/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password, remember }),
  });
  return { ...toCloudSession(payload, remember), recoveryKey: String(payload?.recoveryKey || '') };
}

export async function loginCloudAccount({ email, password, remember }) {
  const { payload } = await cloudRequest('/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password, remember }),
  });
  return toCloudSession(payload, remember);
}


export async function recoverCloudAccount({ email, recoveryKey, nextPassword }) {
  const { payload } = await cloudRequest('/v1/auth/recover', {
    method: 'POST',
    body: JSON.stringify({ email, recoveryKey, nextPassword }),
  });
  return { ok: Boolean(payload?.ok), recoveryKey: String(payload?.recoveryKey || '') };
}

export async function rotateCloudRecoveryKey(session, currentPassword) {
  const { payload } = await cloudRequest('/v1/auth/recovery-key', {
    method: 'POST',
    headers: { 'X-CSRF-Token': session.csrfToken },
    body: JSON.stringify({ currentPassword }),
  });
  return { ok: Boolean(payload?.ok), recoveryKey: String(payload?.recoveryKey || '') };
}

export async function refreshCloudAccountSession(previousSession) {
  const { payload } = await cloudRequest('/v1/session', { method: 'GET' });
  return toCloudSession(payload, previousSession?.remember, previousSession);
}

export async function logoutCloudAccount(session) {
  if (!session?.cloud || !session?.csrfToken) return;
  await cloudRequest('/v1/auth/logout', {
    method: 'POST',
    headers: { 'X-CSRF-Token': session.csrfToken },
  });
}

export async function changeCloudPassword(session, { currentPassword, nextPassword }) {
  const { payload } = await cloudRequest('/v1/auth/change-password', {
    method: 'POST',
    headers: { 'X-CSRF-Token': session.csrfToken },
    body: JSON.stringify({ currentPassword, nextPassword }),
  });
  return payload;
}

export async function deleteCloudAccount(session, password) {
  const { payload } = await cloudRequest('/v1/account', {
    method: 'DELETE',
    headers: { 'X-CSRF-Token': session.csrfToken },
    body: JSON.stringify({ password }),
  });
  return payload;
}
