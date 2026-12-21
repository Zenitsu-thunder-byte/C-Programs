import { CLOUD_API_BASE_URL, CLOUD_SYNC_CONFIGURED } from './cloudConfig.js';

export class CloudApiError extends Error {
  constructor(message, { status = 0, code = 'CLOUD_API_ERROR', payload = null } = {}) {
    super(message);
    this.name = 'CloudApiError';
    this.status = status;
    this.code = code;
    this.payload = payload;
  }
}

function requireConfiguration() {
  if (!CLOUD_SYNC_CONFIGURED) {
    throw new CloudApiError('Cloud services are disabled for this build.', { code: 'CLOUD_NOT_CONFIGURED' });
  }
}

async function readJsonResponse(response) {
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) return null;
  try { return await response.json(); } catch { return null; }
}

export async function cloudRequest(path, options = {}) {
  requireConfiguration();
  let response;
  try {
    response = await fetch(`${CLOUD_API_BASE_URL}${path}`, {
      credentials: 'include',
      ...options,
      headers: {
        Accept: 'application/json',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
    });
  } catch (error) {
    throw new CloudApiError('Florivow could not reach the secure account server.', {
      code: 'CLOUD_UNREACHABLE',
      payload: { cause: error?.message || 'network-error' },
    });
  }

  const payload = await readJsonResponse(response);
  if (!response.ok) {
    throw new CloudApiError(payload?.message || `Cloud request failed with status ${response.status}.`, {
      status: response.status,
      code: payload?.code || 'CLOUD_REQUEST_FAILED',
      payload,
    });
  }
  return { payload, response };
}
