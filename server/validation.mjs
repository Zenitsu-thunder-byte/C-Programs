import { normalizeEmail, normalizeRecoveryKey } from './security.mjs';

export class ValidationError extends Error {
  constructor(message, code = 'VALIDATION_ERROR', status = 400) {
    super(message);
    this.name = 'ValidationError';
    this.code = code;
    this.status = status;
  }
}

export function validateRegistrationInput(body) {
  const name = String(body?.name || '').trim().replace(/\s+/g, ' ');
  const email = normalizeEmail(body?.email);
  const password = String(body?.password || '');
  const remember = Boolean(body?.remember);

  if (name.length < 2 || name.length > 80) throw new ValidationError('Use a display name between 2 and 80 characters.', 'INVALID_NAME');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) throw new ValidationError('Enter a valid email address.', 'INVALID_EMAIL');
  if (password.length < 8 || password.length > 200 || !/[A-Z]/.test(password) || !/\d/.test(password)) {
    throw new ValidationError('Use at least 8 characters with one uppercase letter and one number.', 'WEAK_PASSWORD');
  }
  return { name, email, password, remember };
}

export function validateLoginInput(body) {
  const email = normalizeEmail(body?.email);
  const password = String(body?.password || '');
  const remember = Boolean(body?.remember);
  if (!email || !password || email.length > 254 || password.length > 200) {
    throw new ValidationError('The email or password is incorrect.', 'INVALID_CREDENTIALS', 401);
  }
  return { email, password, remember };
}


export function validateRecoveryInput(body) {
  const email = normalizeEmail(body?.email);
  const recoveryKey = normalizeRecoveryKey(body?.recoveryKey);
  const nextPassword = String(body?.nextPassword || '');

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    throw new ValidationError('Enter a valid email address.', 'INVALID_EMAIL');
  }
  if (recoveryKey.length !== 20) {
    throw new ValidationError('Enter the complete 20-character recovery key.', 'INVALID_RECOVERY_KEY');
  }
  if (nextPassword.length < 8 || nextPassword.length > 200 || !/[A-Z]/.test(nextPassword) || !/\d/.test(nextPassword)) {
    throw new ValidationError('Use at least 8 characters with one uppercase letter and one number.', 'WEAK_PASSWORD');
  }
  return { email, recoveryKey, nextPassword };
}

export function validateGardenEnvelope(body, accountId) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new ValidationError('A garden sync envelope is required.', 'INVALID_GARDEN_ENVELOPE');
  if (String(body.accountId || '') !== String(accountId)) throw new ValidationError('The garden does not belong to this account.', 'ACCOUNT_MISMATCH', 403);
  if (!body.data || typeof body.data !== 'object' || Array.isArray(body.data)) throw new ValidationError('Garden data must be a plain object.', 'INVALID_GARDEN_DATA');
  const serialized = JSON.stringify(body.data);
  if (Buffer.byteLength(serialized) > 1_000_000) throw new ValidationError('Garden data is too large to sync.', 'GARDEN_TOO_LARGE', 413);
  return {
    schemaVersion: Number.isInteger(Number(body.schemaVersion)) ? Number(body.schemaVersion) : 1,
    accountId: String(accountId),
    data: body.data,
    serialized,
  };
}

export function normalizeRevision(value) {
  if (value == null || value === '') return null;
  const normalized = String(value).trim().replace(/^W\//, '').replace(/^"|"$/g, '');
  return /^\d+$/.test(normalized) ? Number(normalized) : null;
}
