import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCallback);
const PASSWORD_KEY_BYTES = 32;
const SCRYPT_OPTIONS = Object.freeze({ N: 16_384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
const RECOVERY_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const RECOVERY_KEY_CHARACTERS = 20;

export function normalizeEmail(value) {
  return String(value || '').trim().toLowerCase();
}

export function normalizeRecoveryKey(value) {
  return String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function createRecoveryKey() {
  const bytes = randomBytes(RECOVERY_KEY_CHARACTERS);
  const characters = Array.from(bytes, byte => RECOVERY_ALPHABET[byte % RECOVERY_ALPHABET.length]);
  return characters.join('').match(/.{1,4}/g).join('-');
}

export function createOpaqueToken(bytes = 32) {
  return randomBytes(bytes).toString('base64url');
}

export function hashToken(value) {
  return createHash('sha256').update(String(value || '')).digest('hex');
}

export function hashTelemetryValue(value) {
  if (!value) return null;
  return createHash('sha256').update(String(value)).digest('hex').slice(0, 24);
}

export async function createPasswordRecord(password) {
  const salt = randomBytes(16);
  const derived = await scrypt(String(password), salt, PASSWORD_KEY_BYTES, SCRYPT_OPTIONS);
  return {
    algorithm: 'scrypt',
    parameters: { N: SCRYPT_OPTIONS.N, r: SCRYPT_OPTIONS.r, p: SCRYPT_OPTIONS.p, keyBytes: PASSWORD_KEY_BYTES },
    salt: salt.toString('base64'),
    hash: Buffer.from(derived).toString('base64'),
  };
}

export async function verifyPassword(password, record) {
  if (!record || record.algorithm !== 'scrypt') return false;
  try {
    const salt = Buffer.from(record.salt, 'base64');
    const expected = Buffer.from(record.hash, 'base64');
    const parameters = record.parameters || {};
    const derived = await scrypt(String(password), salt, expected.length, {
      N: Number(parameters.N) || SCRYPT_OPTIONS.N,
      r: Number(parameters.r) || SCRYPT_OPTIONS.r,
      p: Number(parameters.p) || SCRYPT_OPTIONS.p,
      maxmem: SCRYPT_OPTIONS.maxmem,
    });
    const actual = Buffer.from(derived);
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export function serializePasswordRecord(record) {
  return JSON.stringify(record);
}

export function parsePasswordRecord(value) {
  try {
    const parsed = JSON.parse(String(value || ''));
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function parseCookies(headerValue) {
  const result = {};
  String(headerValue || '').split(';').forEach(part => {
    const separator = part.indexOf('=');
    if (separator < 1) return;
    const key = part.slice(0, separator).trim();
    const value = part.slice(separator + 1).trim();
    if (!key) return;
    try { result[key] = decodeURIComponent(value); } catch { result[key] = value; }
  });
  return result;
}

export function buildSessionCookie(name, token, { maxAgeSeconds, secure = false, clear = false, sameSite = 'Lax' } = {}) {
  const parts = [
    `${name}=${clear ? '' : encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `SameSite=${['Lax', 'Strict', 'None'].includes(sameSite) ? sameSite : 'Lax'}`,
  ];
  if (secure) parts.push('Secure');
  if (clear) {
    parts.push('Max-Age=0', 'Expires=Thu, 01 Jan 1970 00:00:00 GMT');
  } else if (Number.isFinite(maxAgeSeconds)) {
    parts.push(`Max-Age=${Math.max(0, Math.floor(maxAgeSeconds))}`);
  }
  return parts.join('; ');
}

export function safeEqualText(left, right) {
  const a = Buffer.from(String(left || ''));
  const b = Buffer.from(String(right || ''));
  return a.length === b.length && timingSafeEqual(a, b);
}
