export const LOCAL_ACCOUNT_KEY = 'vg-local-account-v1';
export const LOCAL_SESSION_KEY = 'vg-session-v2';
const LEGACY_SESSION_KEY = 'vg-session-v1';

const PERSISTENT_SESSION_MS = 30 * 24 * 60 * 60 * 1000;
const TEMPORARY_SESSION_MS = 12 * 60 * 60 * 1000;
const PBKDF2_ITERATIONS = 210_000;
const PBKDF2_KEY_BYTES = 32;
const RECOVERY_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const RECOVERY_KEY_CHARACTERS = 20;

function parseJson(value) {
  try {
    return JSON.parse(value || 'null');
  } catch {
    return null;
  }
}

function normalizeEmail(value) {
  return String(value || '').trim().toLowerCase();
}

export function normalizeRecoveryKey(value) {
  return String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function createRecoveryKey() {
  const cryptoApi = getCrypto();
  if (!cryptoApi?.getRandomValues) {
    const error = new Error('SECURE_RANDOM_UNAVAILABLE');
    error.code = 'SECURE_RANDOM_UNAVAILABLE';
    throw error;
  }
  const bytes = new Uint8Array(RECOVERY_KEY_CHARACTERS);
  cryptoApi.getRandomValues(bytes);
  const characters = Array.from(bytes, byte => RECOVERY_ALPHABET[byte % RECOVERY_ALPHABET.length]);
  return characters.join('').match(/.{1,4}/g).join('-');
}

function readFrom(storage, key) {
  try {
    return parseJson(storage?.getItem(key));
  } catch {
    return null;
  }
}

function writeTo(storage, key, value) {
  storage.setItem(key, JSON.stringify(value));
}

function removeFrom(storage, key) {
  try {
    storage?.removeItem(key);
  } catch {
    // Storage may be disabled. The in-memory React session still works.
  }
}

function bytesToBase64(bytes) {
  if (typeof btoa === 'function') {
    let binary = '';
    bytes.forEach(byte => { binary += String.fromCharCode(byte); });
    return btoa(binary);
  }
  if (globalThis.Buffer?.from) return globalThis.Buffer.from(bytes).toString('base64');
  throw new Error('Base64 encoding is unavailable.');
}

function base64ToBytes(value) {
  if (typeof atob === 'function') {
    const binary = atob(value);
    return Uint8Array.from(binary, character => character.charCodeAt(0));
  }
  if (globalThis.Buffer?.from) return Uint8Array.from(globalThis.Buffer.from(value, 'base64'));
  throw new Error('Base64 decoding is unavailable.');
}

function getCrypto() {
  return globalThis.crypto || null;
}

function constantTimeEqual(left, right) {
  const a = String(left || '');
  const b = String(right || '');
  let mismatch = a.length ^ b.length;
  const length = Math.max(a.length, b.length);
  for (let index = 0; index < length; index += 1) {
    mismatch |= (a.charCodeAt(index) || 0) ^ (b.charCodeAt(index) || 0);
  }
  return mismatch === 0;
}

async function derivePbkdf2Hash(password, saltBytes, iterations = PBKDF2_ITERATIONS) {
  const cryptoApi = getCrypto();
  if (!cryptoApi?.subtle) return null;
  const passwordBytes = new TextEncoder().encode(String(password || ''));
  const key = await cryptoApi.subtle.importKey('raw', passwordBytes, 'PBKDF2', false, ['deriveBits']);
  const bits = await cryptoApi.subtle.deriveBits({
    name: 'PBKDF2',
    hash: 'SHA-256',
    salt: saltBytes,
    iterations,
  }, key, PBKDF2_KEY_BYTES * 8);
  return bytesToBase64(new Uint8Array(bits));
}

function isPasswordCredential(value) {
  return Boolean(
    value
    && typeof value === 'object'
    && typeof value.algorithm === 'string'
    && typeof value.hash === 'string'
  );
}

export function readLocalAccount() {
  if (typeof window === 'undefined') return null;
  const account = readFrom(window.localStorage, LOCAL_ACCOUNT_KEY);
  if (!account || typeof account !== 'object') return null;

  const email = normalizeEmail(account.email);
  const hasCredential = isPasswordCredential(account.passwordCredential) || Boolean(account.passwordHash);
  if (!email || !hasCredential || !account.name) return null;

  return {
    ...account,
    email,
    createdAt: Number(account.createdAt) || Date.now(),
    dataNamespaceVersion: Number(account.dataNamespaceVersion) || 0,
  };
}

export async function hashPassword(value) {
  const cryptoApi = getCrypto();
  if (!cryptoApi?.subtle) return `local-${value}`;
  const bytes = new TextEncoder().encode(value);
  const digest = await cryptoApi.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function createPasswordCredential(value) {
  const cryptoApi = getCrypto();
  if (!cryptoApi?.subtle || !cryptoApi.getRandomValues) {
    const error = new Error('SECURE_CRYPTO_UNAVAILABLE');
    error.code = 'SECURE_CRYPTO_UNAVAILABLE';
    throw error;
  }

  const salt = new Uint8Array(16);
  cryptoApi.getRandomValues(salt);
  const hash = await derivePbkdf2Hash(value, salt, PBKDF2_ITERATIONS);
  return {
    version: 2,
    algorithm: 'PBKDF2-SHA-256',
    iterations: PBKDF2_ITERATIONS,
    salt: bytesToBase64(salt),
    hash,
  };
}

export async function createRecoveryCredential(value) {
  return createPasswordCredential(normalizeRecoveryKey(value));
}

export async function verifyRecoveryCredential(value, credential) {
  return verifyPasswordCredential(normalizeRecoveryKey(value), credential);
}

export async function verifyPasswordCredential(value, credential) {
  if (!isPasswordCredential(credential)) return false;
  if (credential.algorithm === 'PBKDF2-SHA-256') {
    const iterations = Number(credential.iterations);
    if (!Number.isInteger(iterations) || iterations < 100_000 || !credential.salt) return false;
    try {
      const hash = await derivePbkdf2Hash(value, base64ToBytes(credential.salt), iterations);
      return Boolean(hash) && constantTimeEqual(hash, credential.hash);
    } catch {
      return false;
    }
  }
  if (credential.algorithm === 'SHA-256') {
    return constantTimeEqual(await hashPassword(value), credential.hash);
  }
  return false;
}

export function registerLocalAccount({ name, email, passwordHash, passwordCredential, recoveryCredential }) {
  if (typeof window === 'undefined') throw new Error('STORAGE_UNAVAILABLE');

  const normalizedEmail = normalizeEmail(email);
  const existing = readLocalAccount();

  if (existing) {
    const error = new Error(existing.email === normalizedEmail ? 'EMAIL_EXISTS' : 'DEVICE_ACCOUNT_EXISTS');
    error.code = existing.email === normalizedEmail ? 'EMAIL_EXISTS' : 'DEVICE_ACCOUNT_EXISTS';
    error.existingEmail = existing.email;
    throw error;
  }

  if (!passwordHash && !isPasswordCredential(passwordCredential)) {
    const error = new Error('PASSWORD_CREDENTIAL_REQUIRED');
    error.code = 'PASSWORD_CREDENTIAL_REQUIRED';
    throw error;
  }

  const account = {
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: String(name || '').trim(),
    email: normalizedEmail,
    ...(isPasswordCredential(passwordCredential) ? { passwordCredential } : { passwordHash }),
    ...(isPasswordCredential(recoveryCredential) ? { recoveryCredential } : {}),
    createdAt: Date.now(),
    credentialUpdatedAt: Date.now(),
    dataNamespaceVersion: 1,
  };

  writeTo(window.localStorage, LOCAL_ACCOUNT_KEY, account);
  return account;
}

export function updateLocalAccount(changes) {
  if (typeof window === 'undefined') return null;
  const account = readLocalAccount();
  if (!account) return null;
  const updated = { ...account, ...changes, id: account.id, email: account.email };
  writeTo(window.localStorage, LOCAL_ACCOUNT_KEY, updated);
  return updated;
}

// Kept for compatibility with older callers and tests that already provide a hash.
export function authenticateLocalAccount({ email, passwordHash }) {
  const account = readLocalAccount();
  const normalizedEmail = normalizeEmail(email);
  if (!account || account.email !== normalizedEmail || !account.passwordHash) return null;
  return constantTimeEqual(account.passwordHash, passwordHash) ? account : null;
}

export async function verifyLocalAccount({ email, password }) {
  const account = readLocalAccount();
  const normalizedEmail = normalizeEmail(email);
  if (!account || account.email !== normalizedEmail) return null;

  if (isPasswordCredential(account.passwordCredential)) {
    const verified = await verifyPasswordCredential(password, account.passwordCredential);
    if (!verified) return null;
    if (account.passwordCredential.algorithm === 'PBKDF2-SHA-256') return account;
    const passwordCredential = await createPasswordCredential(password);
    return updateLocalAccount({ passwordCredential, passwordHash: undefined, credentialUpdatedAt: Date.now() });
  }

  if (!account.passwordHash) return null;
  const legacyHash = await hashPassword(password);
  if (!constantTimeEqual(account.passwordHash, legacyHash)) return null;

  // Transparently upgrade legacy SHA-256 records after a successful sign-in.
  const passwordCredential = await createPasswordCredential(password);
  return updateLocalAccount({
    passwordCredential,
    passwordHash: undefined,
    credentialUpdatedAt: Date.now(),
  });
}

export async function resetLocalPassword({ email, recoveryKey, nextPassword, nextRecoveryKey }) {
  const account = readLocalAccount();
  const normalizedEmail = normalizeEmail(email);
  if (!account || account.email !== normalizedEmail || !isPasswordCredential(account.recoveryCredential)) {
    const error = new Error('RECOVERY_UNAVAILABLE');
    error.code = 'RECOVERY_UNAVAILABLE';
    throw error;
  }
  if (!await verifyRecoveryCredential(recoveryKey, account.recoveryCredential)) {
    const error = new Error('RECOVERY_INVALID');
    error.code = 'RECOVERY_INVALID';
    throw error;
  }
  const passwordCredential = await createPasswordCredential(nextPassword);
  const recoveryCredential = await createRecoveryCredential(nextRecoveryKey);
  const updated = updateLocalAccount({
    passwordCredential,
    passwordHash: undefined,
    recoveryCredential,
    credentialUpdatedAt: Date.now(),
    recoveryUpdatedAt: Date.now(),
  });
  clearSession();
  return updated;
}

export async function rotateLocalRecoveryKey({ currentPassword, nextRecoveryKey }) {
  const account = readLocalAccount();
  if (!account || !await verifyLocalAccount({ email: account.email, password: currentPassword })) {
    const error = new Error('INVALID_CREDENTIALS');
    error.code = 'INVALID_CREDENTIALS';
    throw error;
  }
  const recoveryCredential = await createRecoveryCredential(nextRecoveryKey);
  return updateLocalAccount({ recoveryCredential, recoveryUpdatedAt: Date.now() });
}

function buildSession(account, { remember = false, demo = false } = {}) {
  const now = Date.now();
  return {
    version: 2,
    id: `session-${now}-${Math.random().toString(36).slice(2, 8)}`,
    accountId: demo ? 'demo' : account.id,
    name: account.name,
    email: normalizeEmail(account.email),
    demo,
    cloud: false,
    remember,
    signedInAt: now,
    accountCreatedAt: Number(account.createdAt) || now,
    expiresAt: now + (remember ? PERSISTENT_SESSION_MS : TEMPORARY_SESSION_MS),
  };
}

function persistSession(session) {
  if (typeof window === 'undefined') return session;
  const destination = session.remember ? window.localStorage : window.sessionStorage;
  const other = session.remember ? window.sessionStorage : window.localStorage;
  try {
    writeTo(destination, LOCAL_SESSION_KEY, session);
    removeFrom(other, LOCAL_SESSION_KEY);
    removeFrom(window.localStorage, LEGACY_SESSION_KEY);
  } catch {
    // Return an in-memory session even when browser storage is unavailable.
  }
  return session;
}

export function updateStoredSession(session) {
  return persistSession(session);
}

export function createSession(account, options = {}) {
  return persistSession(buildSession(account, options));
}

export function storeCloudSession(account, serverSession, options = {}) {
  const now = Date.now();
  return persistSession({
    version: 3,
    id: String(serverSession.id || `cloud-${account.id}`),
    accountId: String(account.id),
    name: String(account.name || '').trim(),
    email: normalizeEmail(account.email),
    demo: false,
    cloud: true,
    remember: Boolean(options.remember),
    signedInAt: now,
    accountCreatedAt: Number(account.createdAt) || now,
    expiresAt: Number(serverSession.expiresAt),
    csrfToken: String(serverSession.csrfToken || ''),
    cloudRevision: options.cloudRevision == null ? '0' : String(options.cloudRevision),
  });
}

function isSessionShapeValid(session) {
  return Boolean(
    session
    && typeof session === 'object'
    && session.name
    && session.email
    && Number(session.expiresAt) > Date.now()
  );
}

function validateSession(session) {
  if (!isSessionShapeValid(session)) return null;
  if (session.demo || session.cloud) return session;

  const account = readLocalAccount();
  if (!account) return null;
  if (session.accountId && account.id && session.accountId !== account.id) return null;
  if (normalizeEmail(session.email) !== account.email) return null;

  return { ...session, name: account.name, email: account.email, accountCreatedAt: Number(account.createdAt) || session.accountCreatedAt || session.signedInAt };
}

function migrateLegacySession() {
  if (typeof window === 'undefined') return null;
  const legacy = readFrom(window.localStorage, LEGACY_SESSION_KEY);
  if (!legacy?.name || !legacy?.email) return null;

  const account = readLocalAccount();
  const email = normalizeEmail(legacy.email);
  const isDemo = email === 'demo@florivow.local';
  if (!isDemo && (!account || account.email !== email)) {
    removeFrom(window.localStorage, LEGACY_SESSION_KEY);
    return null;
  }

  return createSession(
    isDemo ? { id: 'demo', name: legacy.name, email } : account,
    { remember: true, demo: isDemo }
  );
}

export function getValidSession() {
  if (typeof window === 'undefined') return null;

  const temporary = readFrom(window.sessionStorage, LOCAL_SESSION_KEY);
  const validTemporary = validateSession(temporary);
  if (validTemporary) return validTemporary;
  if (temporary) removeFrom(window.sessionStorage, LOCAL_SESSION_KEY);

  const persistent = readFrom(window.localStorage, LOCAL_SESSION_KEY);
  const validPersistent = validateSession(persistent);
  if (validPersistent) return validPersistent;
  if (persistent) removeFrom(window.localStorage, LOCAL_SESSION_KEY);

  return migrateLegacySession();
}

export function clearSession() {
  if (typeof window === 'undefined') return;
  removeFrom(window.localStorage, LOCAL_SESSION_KEY);
  removeFrom(window.sessionStorage, LOCAL_SESSION_KEY);
  removeFrom(window.localStorage, LEGACY_SESSION_KEY);
}

export function sessionIsStillValid(session) {
  if (!session || Number(session.expiresAt) <= Date.now()) return false;
  if (session.demo || session.cloud) return true;
  const account = readLocalAccount();
  return Boolean(account && normalizeEmail(session.email) === account.email && (!session.accountId || !account.id || session.accountId === account.id));
}
