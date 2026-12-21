import http from 'node:http';
import { randomUUID } from 'node:crypto';
import { loadServerConfig } from './config.mjs';
import { openFlorivowDatabase, createStatements } from './database.mjs';
import { createRateLimiter } from './rateLimit.mjs';
import {
  buildSessionCookie,
  createOpaqueToken,
  createRecoveryKey,
  createPasswordRecord,
  hashTelemetryValue,
  hashToken,
  normalizeRecoveryKey,
  parseCookies,
  parsePasswordRecord,
  safeEqualText,
  serializePasswordRecord,
  verifyPassword,
} from './security.mjs';
import {
  normalizeRevision,
  validateGardenEnvelope,
  validateLoginInput,
  validateRecoveryInput,
  validateRegistrationInput,
  ValidationError,
} from './validation.mjs';

function sendJson(response, status, payload, headers = {}) {
  const body = JSON.stringify(payload);
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    ...headers,
  });
  response.end(body);
}

function getRequestIp(request, config) {
  if (config.trustProxy) {
    const forwarded = String(request.headers['x-forwarded-for'] || '').split(',')[0].trim();
    if (forwarded) return forwarded;
  }
  return request.socket.remoteAddress || 'unknown';
}

function addCorsHeaders(request, response, config) {
  const origin = String(request.headers.origin || '');
  if (!origin || !config.allowedOrigins.includes(origin)) return;
  response.setHeader('Access-Control-Allow-Origin', origin);
  response.setHeader('Vary', 'Origin');
  response.setHeader('Access-Control-Allow-Credentials', 'true');
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-CSRF-Token, If-Match');
  response.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  response.setHeader('Access-Control-Expose-Headers', 'ETag');
}

async function readJsonBody(request, limitBytes) {
  const chunks = [];
  let total = 0;
  for await (const chunk of request) {
    total += chunk.length;
    if (total > limitBytes) throw new ValidationError('Request body is too large.', 'BODY_TOO_LARGE', 413);
    chunks.push(chunk);
  }
  if (!chunks.length) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new ValidationError('Request body must contain valid JSON.', 'INVALID_JSON');
  }
}

function publicUser(row) {
  return {
    id: row.account_id || row.id,
    name: row.name,
    email: row.email,
    createdAt: Number(row.account_created_at || row.created_at),
    emailVerified: Boolean(row.email_verified),
  };
}

function sessionPayload(row, csrfToken) {
  return {
    id: row.id,
    remember: Boolean(row.remember),
    createdAt: Number(row.created_at),
    expiresAt: Number(row.expires_at),
    csrfToken,
  };
}

export function createFlorivowServer(overrides = {}) {
  const config = loadServerConfig(overrides);
  const database = openFlorivowDatabase(config.databasePath);
  const statements = createStatements(database);
  const rateLimiter = createRateLimiter();
  let requestCount = 0;

  function audit(request, eventType, accountId = null, metadata = {}) {
    try {
      statements.insertAudit.run(
        accountId,
        eventType,
        hashTelemetryValue(getRequestIp(request, config)),
        hashTelemetryValue(request.headers['user-agent']),
        JSON.stringify(metadata),
        Date.now(),
      );
    } catch {
      // Security logging must not break the user-facing request.
    }
  }

  function enforceRateLimit(request, response, category, policy) {
    const ip = getRequestIp(request, config);
    const result = rateLimiter.consume(`${category}:${ip}`, policy);
    response.setHeader('X-RateLimit-Remaining', String(result.remaining));
    if (result.allowed) return true;
    const retryAfter = Math.max(1, Math.ceil((result.resetAt - Date.now()) / 1000));
    response.setHeader('Retry-After', String(retryAfter));
    sendJson(response, 429, { code: 'RATE_LIMITED', message: 'Too many attempts. Please try again later.' });
    audit(request, 'rate_limit_blocked', null, { category });
    return false;
  }

  function getAuthenticatedSession(request) {
    const cookies = parseCookies(request.headers.cookie);
    const token = cookies[config.sessionCookieName];
    if (!token) return null;
    const row = statements.findSessionByToken.get(hashToken(token), Date.now());
    if (!row) return null;
    return row;
  }

  function requireSession(request, response) {
    const session = getAuthenticatedSession(request);
    if (!session) {
      sendJson(response, 401, { code: 'AUTH_REQUIRED', message: 'Sign in to continue.' }, {
        'Set-Cookie': buildSessionCookie(config.sessionCookieName, '', { clear: true, secure: config.secureCookies, sameSite: config.sessionCookieSameSite }),
      });
      return null;
    }
    statements.touchSession.run(Date.now(), session.id);
    return session;
  }

  function requireCsrf(request, response, session) {
    const rawToken = String(request.headers['x-csrf-token'] || '');
    if (!rawToken || !safeEqualText(hashToken(rawToken), session.csrf_hash)) {
      sendJson(response, 403, { code: 'CSRF_INVALID', message: 'The security token is missing or expired. Refresh and try again.' });
      audit(request, 'csrf_rejected', session.account_id);
      return false;
    }
    return true;
  }

  function issueSession(account, remember) {
    const now = Date.now();
    const durationMs = remember
      ? config.rememberedSessionDays * 24 * 60 * 60 * 1000
      : config.sessionHours * 60 * 60 * 1000;
    const token = createOpaqueToken(32);
    const csrfToken = createOpaqueToken(24);
    const row = {
      id: randomUUID(),
      account_id: account.id,
      token_hash: hashToken(token),
      csrf_hash: hashToken(csrfToken),
      csrf_token: csrfToken,
      remember: remember ? 1 : 0,
      created_at: now,
      expires_at: now + durationMs,
      last_seen_at: now,
    };
    statements.insertSession.run(
      row.id,
      row.account_id,
      row.token_hash,
      row.csrf_hash,
      row.csrf_token,
      row.remember,
      row.created_at,
      row.expires_at,
      row.last_seen_at,
    );
    return { row, token, csrfToken, maxAgeSeconds: Math.floor(durationMs / 1000) };
  }

  const server = http.createServer(async (request, response) => {
    addCorsHeaders(request, response, config);
    if (request.method === 'OPTIONS') {
      response.writeHead(204);
      response.end();
      return;
    }

    requestCount += 1;
    if (requestCount % 100 === 0) {
      statements.deleteExpiredSessions.run(Date.now());
      rateLimiter.cleanup();
    }

    const requestUrl = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`);
    const route = requestUrl.pathname.replace(/^\/api(?=\/|$)/, '') || '/';

    try {
      if (request.method === 'GET' && route === '/health') {
        sendJson(response, 200, {
          status: 'ok',
          service: 'florivow-api',
          database: 'sqlite',
          time: new Date().toISOString(),
        });
        return;
      }

      if (request.method === 'POST' && route === '/v1/auth/register') {
        if (!enforceRateLimit(request, response, 'register', { limit: 5, windowMs: 60 * 60 * 1000 })) return;
        const input = validateRegistrationInput(await readJsonBody(request, config.bodyLimitBytes));
        if (statements.findAccountByEmail.get(input.email)) {
          audit(request, 'registration_duplicate', null, { emailHash: hashTelemetryValue(input.email) });
          sendJson(response, 409, { code: 'EMAIL_EXISTS', message: 'An account with this email already exists.' });
          return;
        }

        const now = Date.now();
        const account = {
          id: randomUUID(),
          email: input.email,
          name: input.name,
          created_at: now,
        };
        const passwordRecord = await createPasswordRecord(input.password);
        const recoveryKey = createRecoveryKey();
        const recoveryKeyHash = hashToken(normalizeRecoveryKey(recoveryKey));
        database.exec('BEGIN IMMEDIATE;');
        try {
          statements.insertAccount.run(account.id, account.email, account.name, serializePasswordRecord(passwordRecord), recoveryKeyHash, now, now);
          statements.insertGarden.run(account.id, 1, 0, '{}', now);
          database.exec('COMMIT;');
        } catch (error) {
          database.exec('ROLLBACK;');
          throw error;
        }

        const issued = issueSession(account, input.remember);
        audit(request, 'account_registered', account.id);
        sendJson(response, 201, {
          user: publicUser(account),
          session: sessionPayload(issued.row, issued.csrfToken),
          recoveryKey,
        }, {
          'Set-Cookie': buildSessionCookie(config.sessionCookieName, issued.token, {
            maxAgeSeconds: input.remember ? issued.maxAgeSeconds : undefined,
            secure: config.secureCookies,
            sameSite: config.sessionCookieSameSite,
          }),
        });
        return;
      }

      if (request.method === 'POST' && route === '/v1/auth/recover') {
        if (!enforceRateLimit(request, response, 'recover', { limit: 5, windowMs: 60 * 60 * 1000 })) return;
        const input = validateRecoveryInput(await readJsonBody(request, config.bodyLimitBytes));
        const account = statements.findAccountByEmail.get(input.email);
        const suppliedHash = hashToken(input.recoveryKey);
        const recoveryMatches = Boolean(account?.recovery_key_hash)
          && safeEqualText(suppliedHash, account.recovery_key_hash);

        if (!account || !recoveryMatches) {
          audit(request, 'recovery_failed', account?.id || null, { emailHash: hashTelemetryValue(input.email) });
          sendJson(response, 401, { code: 'RECOVERY_INVALID', message: 'The email or recovery key is incorrect.' });
          return;
        }

        const nextPasswordRecord = await createPasswordRecord(input.nextPassword);
        const nextRecoveryKey = createRecoveryKey();
        const nextRecoveryHash = hashToken(normalizeRecoveryKey(nextRecoveryKey));
        database.exec('BEGIN IMMEDIATE;');
        try {
          statements.updatePasswordAndRecovery.run(serializePasswordRecord(nextPasswordRecord), nextRecoveryHash, Date.now(), account.id);
          statements.deleteSessionsByAccount.run(account.id);
          database.exec('COMMIT;');
        } catch (error) {
          database.exec('ROLLBACK;');
          throw error;
        }
        audit(request, 'password_recovered', account.id);
        sendJson(response, 200, { ok: true, recoveryKey: nextRecoveryKey }, {
          'Set-Cookie': buildSessionCookie(config.sessionCookieName, '', { clear: true, secure: config.secureCookies, sameSite: config.sessionCookieSameSite }),
        });
        return;
      }

      if (request.method === 'POST' && route === '/v1/auth/login') {
        if (!enforceRateLimit(request, response, 'login', { limit: 10, windowMs: 15 * 60 * 1000 })) return;
        const input = validateLoginInput(await readJsonBody(request, config.bodyLimitBytes));
        const account = statements.findAccountByEmail.get(input.email);
        const validPassword = account
          ? await verifyPassword(input.password, parsePasswordRecord(account.password_record))
          : false;
        if (!account || !validPassword) {
          audit(request, 'login_failed', account?.id || null, { emailHash: hashTelemetryValue(input.email) });
          sendJson(response, 401, { code: 'INVALID_CREDENTIALS', message: 'The email or password is incorrect.' });
          return;
        }

        const issued = issueSession(account, input.remember);
        audit(request, 'login_succeeded', account.id);
        sendJson(response, 200, {
          user: publicUser(account),
          session: sessionPayload(issued.row, issued.csrfToken),
        }, {
          'Set-Cookie': buildSessionCookie(config.sessionCookieName, issued.token, {
            maxAgeSeconds: input.remember ? issued.maxAgeSeconds : undefined,
            secure: config.secureCookies,
            sameSite: config.sessionCookieSameSite,
          }),
        });
        return;
      }

      if (request.method === 'GET' && route === '/v1/session') {
        const session = requireSession(request, response);
        if (!session) return;
        sendJson(response, 200, {
          user: publicUser(session),
          session: sessionPayload(session, session.csrf_token),
        });
        return;
      }

      if (request.method === 'POST' && route === '/v1/auth/logout') {
        const session = requireSession(request, response);
        if (!session) return;
        if (!requireCsrf(request, response, session)) return;
        statements.deleteSession.run(session.id);
        audit(request, 'logout', session.account_id);
        sendJson(response, 200, { ok: true }, {
          'Set-Cookie': buildSessionCookie(config.sessionCookieName, '', { clear: true, secure: config.secureCookies, sameSite: config.sessionCookieSameSite }),
        });
        return;
      }

      if (request.method === 'POST' && route === '/v1/auth/recovery-key') {
        const session = requireSession(request, response);
        if (!session) return;
        if (!requireCsrf(request, response, session)) return;
        if (!enforceRateLimit(request, response, `recovery-key:${session.account_id}`, { limit: 5, windowMs: 60 * 60 * 1000 })) return;
        const body = await readJsonBody(request, config.bodyLimitBytes);
        const account = statements.findAccountById.get(session.account_id);
        if (!account || !await verifyPassword(String(body.currentPassword || ''), parsePasswordRecord(account.password_record))) {
          sendJson(response, 401, { code: 'INVALID_CREDENTIALS', message: 'Enter your current password to create a new recovery key.' });
          return;
        }
        const recoveryKey = createRecoveryKey();
        statements.updateRecoveryKey.run(hashToken(normalizeRecoveryKey(recoveryKey)), Date.now(), account.id);
        audit(request, 'recovery_key_rotated', account.id);
        sendJson(response, 200, { ok: true, recoveryKey });
        return;
      }

      if (request.method === 'POST' && route === '/v1/auth/change-password') {
        const session = requireSession(request, response);
        if (!session) return;
        if (!requireCsrf(request, response, session)) return;
        if (!enforceRateLimit(request, response, `password:${session.account_id}`, { limit: 5, windowMs: 60 * 60 * 1000 })) return;
        const body = await readJsonBody(request, config.bodyLimitBytes);
        const currentPassword = String(body.currentPassword || '');
        const nextPassword = String(body.nextPassword || '');
        const account = statements.findAccountById.get(session.account_id);
        if (!account || !await verifyPassword(currentPassword, parsePasswordRecord(account.password_record))) {
          sendJson(response, 401, { code: 'INVALID_CREDENTIALS', message: 'The current password is incorrect.' });
          return;
        }
        validateRegistrationInput({ name: account.name, email: account.email, password: nextPassword });
        const record = await createPasswordRecord(nextPassword);
        statements.updatePassword.run(serializePasswordRecord(record), Date.now(), account.id);
        statements.deleteOtherSessions.run(account.id, session.id);
        audit(request, 'password_changed', account.id);
        sendJson(response, 200, { ok: true });
        return;
      }

      if (request.method === 'DELETE' && route === '/v1/account') {
        const session = requireSession(request, response);
        if (!session) return;
        if (!requireCsrf(request, response, session)) return;
        const body = await readJsonBody(request, config.bodyLimitBytes);
        const account = statements.findAccountById.get(session.account_id);
        if (!account || !await verifyPassword(String(body.password || ''), parsePasswordRecord(account.password_record))) {
          sendJson(response, 401, { code: 'INVALID_CREDENTIALS', message: 'Enter your password to delete this account.' });
          return;
        }
        audit(request, 'account_deleted', account.id);
        statements.deleteAuditByAccount.run(account.id);
        statements.deleteAccount.run(account.id);
        sendJson(response, 200, { ok: true }, {
          'Set-Cookie': buildSessionCookie(config.sessionCookieName, '', { clear: true, secure: config.secureCookies, sameSite: config.sessionCookieSameSite }),
        });
        return;
      }

      if (request.method === 'GET' && route === '/v1/garden') {
        const session = requireSession(request, response);
        if (!session) return;
        const document = statements.findGarden.get(session.account_id) || {
          account_id: session.account_id,
          schema_version: 1,
          revision: 0,
          data_json: '{}',
          updated_at: Date.now(),
        };
        let data = {};
        try { data = JSON.parse(document.data_json); } catch { data = {}; }
        sendJson(response, 200, {
          schemaVersion: Number(document.schema_version),
          accountId: session.account_id,
          revision: String(document.revision),
          updatedAt: new Date(Number(document.updated_at)).toISOString(),
          data,
        }, { ETag: `"${document.revision}"` });
        return;
      }

      if (request.method === 'PUT' && route === '/v1/garden') {
        const session = requireSession(request, response);
        if (!session) return;
        if (!requireCsrf(request, response, session)) return;
        const envelope = validateGardenEnvelope(await readJsonBody(request, config.bodyLimitBytes), session.account_id);
        const expectedRevision = normalizeRevision(request.headers['if-match']);
        const current = statements.findGarden.get(session.account_id);
        const currentRevision = Number(current?.revision || 0);
        if (expectedRevision == null || expectedRevision !== currentRevision) {
          sendJson(response, 409, {
            code: 'REVISION_CONFLICT',
            message: 'This garden changed on another device. Reload before syncing again.',
            currentRevision: String(currentRevision),
          }, { ETag: `"${currentRevision}"` });
          audit(request, 'garden_conflict', session.account_id, { expectedRevision, currentRevision });
          return;
        }

        const nextRevision = currentRevision + 1;
        const updatedAt = Date.now();
        if (current) statements.updateGarden.run(envelope.schemaVersion, nextRevision, envelope.serialized, updatedAt, session.account_id);
        else statements.insertGarden.run(session.account_id, envelope.schemaVersion, nextRevision, envelope.serialized, updatedAt);
        audit(request, 'garden_synced', session.account_id, { revision: nextRevision, bytes: Buffer.byteLength(envelope.serialized) });
        sendJson(response, 200, {
          schemaVersion: envelope.schemaVersion,
          accountId: session.account_id,
          revision: String(nextRevision),
          updatedAt: new Date(updatedAt).toISOString(),
          data: envelope.data,
        }, { ETag: `"${nextRevision}"` });
        return;
      }

      sendJson(response, 404, { code: 'NOT_FOUND', message: 'API route not found.' });
    } catch (error) {
      if (error instanceof ValidationError) {
        sendJson(response, error.status, { code: error.code, message: error.message });
        return;
      }
      console.error('[Florivow API]', error);
      sendJson(response, 500, { code: 'INTERNAL_ERROR', message: 'The server could not complete this request.' });
    }
  });

  return {
    server,
    database,
    config,
    close() {
      return new Promise((resolve, reject) => {
        const finish = () => {
          try { database.close(); } catch { /* Already closed. */ }
          resolve();
        };
        if (!server.listening) return finish();
        server.close(error => error ? reject(error) : finish());
      });
    },
  };
}
