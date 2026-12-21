import { pullCloudGarden } from './cloudSync.js';
import {
  DATA_NAMESPACE_VERSION,
  clearScopedStorage,
  getScopedStorageKey,
  getSessionDataScope,
  writeScopedStorage,
} from './storageScope.js';

const CLOUD_BASE_SUFFIX = 'cloud-sync-base';
const CLOUD_CONFLICT_SUFFIX = 'cloud-sync-conflict';

function clone(value) {
  try { return structuredClone(value); } catch {
    try { return JSON.parse(JSON.stringify(value)); } catch { return value; }
  }
}

export function getCloudBaseKey(scope) {
  return getScopedStorageKey(scope, CLOUD_BASE_SUFFIX);
}

export function getCloudConflictKey(scope) {
  return getScopedStorageKey(scope, CLOUD_CONFLICT_SUFFIX);
}

export function storeCloudBase(scope, data, revision) {
  try {
    window.localStorage.setItem(getCloudBaseKey(scope), JSON.stringify({ data, revision, storedAt: Date.now() }));
  } catch { /* The local cache is optional. */ }
}

export function storeCloudConflict(scope, { localData, remoteData, localRevision, remoteRevision }) {
  try {
    window.localStorage.setItem(getCloudConflictKey(scope), JSON.stringify({
      createdAt: Date.now(),
      localRevision,
      remoteRevision,
      localData,
      remoteData,
    }));
  } catch { /* A conflict notice still appears even if storage is full. */ }
}

export async function hydrateCloudGarden(session, { signal } = {}) {
  if (!session?.cloud || typeof window === 'undefined') return { revision: session?.cloudRevision || '0', hydrated: false };
  const remote = await pullCloudGarden({ signal });
  const scope = getSessionDataScope(session);
  const data = remote?.data && typeof remote.data === 'object' && !Array.isArray(remote.data) ? remote.data : {};
  const entries = Object.entries(data);
  const numericRevision = Number(String(remote.revision || '0').replace(/[^0-9]/g, '')) || 0;

  if (entries.length || numericRevision > 0) {
    clearScopedStorage(scope);
    entries.forEach(([key, value]) => writeScopedStorage(scope, key, clone(value)));
    window.localStorage.setItem(getScopedStorageKey(scope, 'namespace-meta'), JSON.stringify({
      version: DATA_NAMESPACE_VERSION,
      scope,
      initializedAt: Date.now(),
      source: 'cloud-hydration',
    }));
  }
  storeCloudBase(scope, data, remote.revision || '0');
  return { revision: remote.revision || '0', hydrated: entries.length > 0, data };
}
