import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCloudSyncEnvelope, CloudApiError } from '../src/cloudSync.js';

test('cloud sync envelopes carry account, revision, and schema metadata', () => {
  const envelope = buildCloudSyncEnvelope({
    accountId: 'account-1',
    revision: 'rev-9',
    updatedAt: '2026-08-02T06:30:00.000Z',
    data: { habits: [] },
  });
  assert.equal(envelope.schemaVersion, 1);
  assert.equal(envelope.accountId, 'account-1');
  assert.equal(envelope.revision, 'rev-9');
  assert.deepEqual(envelope.data, { habits: [] });
});

test('cloud sync envelopes reject missing identities and invalid data', () => {
  assert.throws(
    () => buildCloudSyncEnvelope({ data: {} }),
    error => error instanceof CloudApiError && error.code === 'ACCOUNT_ID_REQUIRED',
  );
  assert.throws(
    () => buildCloudSyncEnvelope({ accountId: 'account-1', data: [] }),
    error => error instanceof CloudApiError && error.code === 'INVALID_GARDEN_DATA',
  );
});
