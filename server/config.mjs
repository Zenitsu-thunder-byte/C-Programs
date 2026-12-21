import path from 'node:path';

function toPositiveInteger(value, fallback) {
  const parsed = Number.parseInt(String(value ?? ''), 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function normalizeSameSite(value, fallback = 'Lax') {
  const normalized = String(value || fallback).trim().toLowerCase();
  if (normalized === 'none') return 'None';
  if (normalized === 'strict') return 'Strict';
  return 'Lax';
}

function splitOrigins(value) {
  return String(value || 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean);
}

export function loadServerConfig(overrides = {}) {
  const rootDirectory = overrides.rootDirectory || process.cwd();
  const environment = overrides.environment || process.env.NODE_ENV || 'development';
  return {
    environment,
    host: overrides.host || process.env.HOST || '127.0.0.1',
    port: toPositiveInteger(overrides.port ?? process.env.PORT, 8787),
    databasePath: overrides.databasePath || process.env.DATABASE_PATH || path.join(rootDirectory, 'data', 'florivow.sqlite'),
    allowedOrigins: overrides.allowedOrigins || splitOrigins(process.env.CLIENT_ORIGIN),
    sessionCookieName: overrides.sessionCookieName || process.env.SESSION_COOKIE_NAME || 'florivow_session',
    sessionCookieSameSite: normalizeSameSite(overrides.sessionCookieSameSite ?? process.env.SESSION_COOKIE_SAMESITE, environment === 'production' ? 'None' : 'Lax'),
    trustProxy: String((overrides.trustProxy ?? process.env.TRUST_PROXY) || '').toLowerCase() === 'true',
    secureCookies: overrides.secureCookies ?? (environment === 'production'),
    bodyLimitBytes: toPositiveInteger(overrides.bodyLimitBytes ?? process.env.BODY_LIMIT_BYTES, 1_500_000),
    sessionHours: toPositiveInteger(overrides.sessionHours ?? process.env.SESSION_HOURS, 12),
    rememberedSessionDays: toPositiveInteger(overrides.rememberedSessionDays ?? process.env.REMEMBERED_SESSION_DAYS, 30),
  };
}
