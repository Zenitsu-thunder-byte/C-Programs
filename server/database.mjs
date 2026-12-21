import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export function openFlorivowDatabase(databasePath) {
  if (databasePath !== ':memory:') fs.mkdirSync(path.dirname(databasePath), { recursive: true });
  const database = new DatabaseSync(databasePath);
  database.exec('PRAGMA foreign_keys = ON;');
  database.exec('PRAGMA journal_mode = WAL;');
  database.exec('PRAGMA busy_timeout = 5000;');
  database.exec(`
    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      name TEXT NOT NULL,
      password_record TEXT NOT NULL,
      recovery_key_hash TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      email_verified INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      csrf_hash TEXT NOT NULL,
      csrf_token TEXT NOT NULL,
      remember INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      last_seen_at INTEGER NOT NULL,
      FOREIGN KEY(account_id) REFERENCES accounts(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS sessions_account_idx ON sessions(account_id);
    CREATE INDEX IF NOT EXISTS sessions_expiry_idx ON sessions(expires_at);

    CREATE TABLE IF NOT EXISTS garden_documents (
      account_id TEXT PRIMARY KEY,
      schema_version INTEGER NOT NULL DEFAULT 1,
      revision INTEGER NOT NULL DEFAULT 0,
      data_json TEXT NOT NULL DEFAULT '{}',
      updated_at INTEGER NOT NULL,
      FOREIGN KEY(account_id) REFERENCES accounts(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS audit_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      account_id TEXT,
      event_type TEXT NOT NULL,
      ip_hash TEXT,
      user_agent_hash TEXT,
      metadata_json TEXT NOT NULL DEFAULT '{}',
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS audit_account_idx ON audit_events(account_id, created_at DESC);
  `);

  const accountColumns = database.prepare('PRAGMA table_info(accounts)').all();
  if (!accountColumns.some(column => column.name === 'recovery_key_hash')) {
    database.exec('ALTER TABLE accounts ADD COLUMN recovery_key_hash TEXT;');
  }

  return database;
}

export function createStatements(database) {
  return {
    insertAccount: database.prepare('INSERT INTO accounts (id, email, name, password_record, recovery_key_hash, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)'),
    findAccountByEmail: database.prepare('SELECT * FROM accounts WHERE email = ? COLLATE NOCASE LIMIT 1'),
    findAccountById: database.prepare('SELECT * FROM accounts WHERE id = ? LIMIT 1'),
    updatePassword: database.prepare('UPDATE accounts SET password_record = ?, updated_at = ? WHERE id = ?'),
    updatePasswordAndRecovery: database.prepare('UPDATE accounts SET password_record = ?, recovery_key_hash = ?, updated_at = ? WHERE id = ?'),
    updateRecoveryKey: database.prepare('UPDATE accounts SET recovery_key_hash = ?, updated_at = ? WHERE id = ?'),
    deleteAccount: database.prepare('DELETE FROM accounts WHERE id = ?'),
    insertSession: database.prepare('INSERT INTO sessions (id, account_id, token_hash, csrf_hash, csrf_token, remember, created_at, expires_at, last_seen_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'),
    findSessionByToken: database.prepare(`
      SELECT sessions.*, accounts.email, accounts.name, accounts.created_at AS account_created_at
      FROM sessions JOIN accounts ON accounts.id = sessions.account_id
      WHERE sessions.token_hash = ? AND sessions.expires_at > ? LIMIT 1
    `),
    touchSession: database.prepare('UPDATE sessions SET last_seen_at = ? WHERE id = ?'),
    deleteSession: database.prepare('DELETE FROM sessions WHERE id = ?'),
    deleteOtherSessions: database.prepare('DELETE FROM sessions WHERE account_id = ? AND id <> ?'),
    deleteSessionsByAccount: database.prepare('DELETE FROM sessions WHERE account_id = ?'),
    deleteAuditByAccount: database.prepare('DELETE FROM audit_events WHERE account_id = ?'),
    deleteExpiredSessions: database.prepare('DELETE FROM sessions WHERE expires_at <= ?'),
    findGarden: database.prepare('SELECT * FROM garden_documents WHERE account_id = ? LIMIT 1'),
    insertGarden: database.prepare('INSERT INTO garden_documents (account_id, schema_version, revision, data_json, updated_at) VALUES (?, ?, ?, ?, ?)'),
    updateGarden: database.prepare('UPDATE garden_documents SET schema_version = ?, revision = ?, data_json = ?, updated_at = ? WHERE account_id = ?'),
    insertAudit: database.prepare('INSERT INTO audit_events (account_id, event_type, ip_hash, user_agent_hash, metadata_json, created_at) VALUES (?, ?, ?, ?, ?, ?)'),
  };
}
