export function canRestoreCachedCloudSession({ session, error, online, now = Date.now() } = {}) {
  if (!session?.cloud || !session.accountId || Number(session.expiresAt) <= Number(now)) return false;
  return online === false || error?.code === 'CLOUD_UNREACHABLE';
}

export function isExpiredCloudSessionError(error) {
  return Boolean(error && (error.status === 401 || error.code === 'AUTH_REQUIRED'));
}
