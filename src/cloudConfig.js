const explicitValue = String(import.meta.env?.VITE_API_BASE_URL ?? '').trim();
const developmentDefault = import.meta.env?.DEV ? '/api' : '';
const configuredValue = explicitValue || developmentDefault;
const disabled = ['off', 'false', 'disabled', 'local'].includes(configuredValue.toLowerCase());

export const CLOUD_API_BASE_URL = disabled ? '' : configuredValue.replace(/\/+$/, '');
export const CLOUD_SYNC_CONFIGURED = !disabled && Boolean(CLOUD_API_BASE_URL);

export function getDataStorageMode() {
  return CLOUD_SYNC_CONFIGURED ? 'cloud-primary' : 'local-only';
}

export async function checkCloudApiHealth({ signal } = {}) {
  if (!CLOUD_SYNC_CONFIGURED) return { configured: false, reachable: false, status: 'local-only' };
  try {
    const response = await fetch(`${CLOUD_API_BASE_URL}/health`, {
      method: 'GET',
      credentials: 'include',
      headers: { Accept: 'application/json' },
      signal,
    });
    return { configured: true, reachable: response.ok, status: response.ok ? 'available' : 'unavailable' };
  } catch {
    return { configured: true, reachable: false, status: 'unavailable' };
  }
}
