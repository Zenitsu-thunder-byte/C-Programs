import { readLocalAccount, updateLocalAccount } from './auth.js';

export const DATA_NAMESPACE_VERSION = 1;
export const DATA_NAMESPACE_PREFIX = `vg-user-data-v${DATA_NAMESPACE_VERSION}`;

export const DATA_KEYS = {
  habits: 'habits-v3',
  plots: 'plots-v1',
  inventory: 'inventory-v1',
  harvestHistory: 'harvest-history-v1',
  harvestSales: 'harvest-sales-v1',
  harvestDiscoveries: 'harvest-discoveries-v1',
  coins: 'coins-v1',
  seeds: 'seeds-v1',
  waterDrops: 'water-drops-v1',
  seedInventory: 'seed-inventory-v1',
  activities: 'daily-activities-v2',
  dailyChallengeRewardDate: 'daily-challenge-reward-date-v1',
  fitnessConnections: 'fitness-connections-v1',
  fitnessData: 'fitness-data-v1',
  profilePrefs: 'profile-prefs-v2',
  profile: 'profile-v2',
  onboardingCompleted: 'onboarding-completed-v1',
  activeMissionTimer: 'active-mission-timer-v1',
  activeGpsRun: 'active-gps-run-v1',
  gpsRunRewardDate: 'gps-run-reward-date-v1',
  lastBackupAt: 'last-backup-at-v1',
  gardenGame: 'garden-game-v1',
  rewardGuideSeen: 'reward-guide-seen-v1',
  dailyReturn: 'daily-return-v1',
};

const LEGACY_KEY_MAP = {
  [DATA_KEYS.habits]: 'vg-habits-v3',
  [DATA_KEYS.plots]: 'vg-plots-v1',
  [DATA_KEYS.inventory]: 'vg-inventory-v1',
  [DATA_KEYS.harvestHistory]: 'vg-harvest-history-v1',
  [DATA_KEYS.coins]: 'vg-coins-v1',
  [DATA_KEYS.seeds]: 'vg-seeds-v1',
  [DATA_KEYS.waterDrops]: 'vg-water-drops-v1',
  [DATA_KEYS.seedInventory]: 'vg-seed-inventory-v1',
  [DATA_KEYS.activities]: 'vg-daily-activities-v2',
  [DATA_KEYS.dailyChallengeRewardDate]: 'vg-daily-challenge-reward-date-v1',
  [DATA_KEYS.fitnessConnections]: 'vg-fitness-connections-v1',
  [DATA_KEYS.fitnessData]: 'vg-fitness-data-v1',
  [DATA_KEYS.profilePrefs]: 'vg-profile-prefs-v2',
  [DATA_KEYS.profile]: 'vg-profile-v2',
  [DATA_KEYS.activeMissionTimer]: 'vg-active-mission-timer-v1',
  [DATA_KEYS.gpsRunRewardDate]: 'vg-gps-run-reward-date-v1',
};

function cloneValue(value) {
  if (typeof structuredClone === 'function') {
    try { return structuredClone(value); } catch { /* Fall through to JSON cloning. */ }
  }
  try { return JSON.parse(JSON.stringify(value)); } catch { return value; }
}

function parseStoredValue(value, fallback) {
  try {
    return value == null ? cloneValue(fallback) : JSON.parse(value);
  } catch {
    return cloneValue(fallback);
  }
}

function writeStoredValue(key, value) {
  window.localStorage.setItem(key, JSON.stringify(value));
}

export function getSessionDataScope(session) {
  if (!session) return 'signed-out';
  if (session.demo) return 'demo';
  return String(session.accountId || session.email || 'local-account').replace(/[^a-zA-Z0-9._-]/g, '_');
}

export function getScopedStorageKey(scope, key) {
  return `${DATA_NAMESPACE_PREFIX}:${scope}:${key}`;
}

export function getScopedStoragePrefix(scope) {
  return `${DATA_NAMESPACE_PREFIX}:${scope}:`;
}

export function readScopedStorage(scope, key, fallback = null) {
  if (typeof window === 'undefined') return cloneValue(fallback);
  try {
    return parseStoredValue(window.localStorage.getItem(getScopedStorageKey(scope, key)), fallback);
  } catch {
    return cloneValue(fallback);
  }
}

export function writeScopedStorage(scope, key, value) {
  if (typeof window === 'undefined') return;
  writeStoredValue(getScopedStorageKey(scope, key), value);
}

export function hasLegacyGardenData() {
  if (typeof window === 'undefined') return false;
  return Object.values(LEGACY_KEY_MAP).some(key => window.localStorage.getItem(key) != null);
}

export function ensureSessionDataInitialized(session, defaults) {
  if (typeof window === 'undefined' || !session) return;

  const scope = getSessionDataScope(session);
  const markerKey = getScopedStorageKey(scope, 'namespace-meta');
  if (window.localStorage.getItem(markerKey)) return;

  const account = session.demo ? null : readLocalAccount();
  const legacyEligible = !session.demo && !account?.dataNamespaceVersion;
  const migrateLegacy = legacyEligible && hasLegacyGardenData();

  Object.entries(defaults).forEach(([key, fallback]) => {
    let value = cloneValue(fallback);
    const legacyKey = LEGACY_KEY_MAP[key];
    if (migrateLegacy && legacyKey) {
      value = parseStoredValue(window.localStorage.getItem(legacyKey), fallback);
    }
    writeScopedStorage(scope, key, value);
  });

  // An existing installation with any legacy garden data should continue directly
  // into the app. Brand-new accounts deliberately enter onboarding.
  if (migrateLegacy) {
    writeScopedStorage(scope, DATA_KEYS.onboardingCompleted, true);
  }

  writeStoredValue(markerKey, {
    version: DATA_NAMESPACE_VERSION,
    scope,
    initializedAt: Date.now(),
    source: migrateLegacy ? 'legacy-migration' : session.demo ? 'demo-seed' : 'clean-account',
  });

  if (!session.demo && account) {
    updateLocalAccount({ dataNamespaceVersion: DATA_NAMESPACE_VERSION });
  }
}

export function getScopedEntries(scope) {
  if (typeof window === 'undefined') return {};
  const prefix = getScopedStoragePrefix(scope);
  const result = {};

  for (let index = 0; index < window.localStorage.length; index += 1) {
    const fullKey = window.localStorage.key(index);
    if (!fullKey?.startsWith(prefix)) continue;
    const shortKey = fullKey.slice(prefix.length);
    result[shortKey] = parseStoredValue(window.localStorage.getItem(fullKey), null);
  }
  return result;
}

export function clearScopedStorage(scope) {
  if (typeof window === 'undefined') return;
  const prefix = getScopedStoragePrefix(scope);
  const keys = [];
  for (let index = 0; index < window.localStorage.length; index += 1) {
    const key = window.localStorage.key(index);
    if (key?.startsWith(prefix)) keys.push(key);
  }
  keys.forEach(key => window.localStorage.removeItem(key));
}
