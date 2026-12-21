import { cloudRequest, CloudApiError } from './cloudApi.js';

export { CloudApiError };
export const CLOUD_SYNC_SCHEMA_VERSION = 1;

export function buildCloudSyncEnvelope({ accountId, data, revision = null, updatedAt = new Date().toISOString() }) {
  if (!accountId) throw new CloudApiError('A cloud account ID is required.', { code: 'ACCOUNT_ID_REQUIRED' });
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new CloudApiError('Garden data must be a plain object.', { code: 'INVALID_GARDEN_DATA' });
  }
  return {
    schemaVersion: CLOUD_SYNC_SCHEMA_VERSION,
    accountId: String(accountId),
    revision: revision == null ? null : String(revision),
    updatedAt,
    data,
  };
}

export async function fetchCloudSession({ signal } = {}) {
  const { payload } = await cloudRequest('/v1/session', { method: 'GET', signal });
  return payload;
}

export async function pullCloudGarden({ signal } = {}) {
  const { payload, response } = await cloudRequest('/v1/garden', { method: 'GET', signal });
  return {
    ...payload,
    revision: response.headers.get('etag') || payload?.revision || '0',
  };
}

export async function pushCloudGarden(envelope, { expectedRevision = null, csrfToken, signal } = {}) {
  const headers = {};
  if (expectedRevision != null) headers['If-Match'] = String(expectedRevision);
  if (csrfToken) headers['X-CSRF-Token'] = String(csrfToken);
  const { payload, response } = await cloudRequest('/v1/garden', {
    method: 'PUT',
    headers,
    body: JSON.stringify(envelope),
    signal,
  });
  return {
    ...payload,
    revision: response.headers.get('etag') || payload?.revision || null,
  };
}
