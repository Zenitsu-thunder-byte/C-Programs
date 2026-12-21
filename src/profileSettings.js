import { clearScopedStorage, DATA_KEYS, getScopedEntries, getSessionDataScope, writeScopedStorage } from './storageScope.js';
import { LOCAL_ACCOUNT_KEY, LOCAL_SESSION_KEY } from './auth.js';

export const PROFILE_PREFS_KEY = 'profile-prefs-v2';
export const PROFILE_KEY = 'profile-v2';

export const DEFAULT_PROFILE_PREFS = {
  reminders: false,
  reminderTime: '20:00',
  dailyBrief: true,
  eveningReflection: true,
  sound: true,
  reducedMotion: false,
  reducedTransparency: false,
  highContrast: false,
  comfortableText: false,
  private: true,
};



const RESTORABLE_DATA_KEYS = new Set([
  DATA_KEYS.habits,
  DATA_KEYS.plots,
  DATA_KEYS.inventory,
  DATA_KEYS.harvestHistory,
  DATA_KEYS.coins,
  DATA_KEYS.seeds,
  DATA_KEYS.waterDrops,
  DATA_KEYS.seedInventory,
  DATA_KEYS.activities,
  DATA_KEYS.dailyChallengeRewardDate,
  DATA_KEYS.fitnessConnections,
  DATA_KEYS.fitnessData,
  DATA_KEYS.profilePrefs,
  DATA_KEYS.profile,
  DATA_KEYS.onboardingCompleted,
  DATA_KEYS.gpsRunRewardDate,
  DATA_KEYS.gardenGame,
  DATA_KEYS.dailyReturn,
]);

const ARRAY_DATA_KEYS = new Set([
  DATA_KEYS.habits,
  DATA_KEYS.plots,
  DATA_KEYS.harvestHistory,
  DATA_KEYS.activities,
]);

const OBJECT_DATA_KEYS = new Set([
  DATA_KEYS.inventory,
  DATA_KEYS.seedInventory,
  DATA_KEYS.fitnessConnections,
  DATA_KEYS.fitnessData,
  DATA_KEYS.profilePrefs,
  DATA_KEYS.profile,
  DATA_KEYS.gardenGame,
  DATA_KEYS.dailyReturn,
]);

const NUMBER_DATA_KEYS = new Set([DATA_KEYS.coins, DATA_KEYS.seeds, DATA_KEYS.waterDrops]);
const LEGACY_PRODUCT_NAME = ['Bloom', 'stead'].join('');

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isValidBackupValue(key, value) {
  if (ARRAY_DATA_KEYS.has(key)) return Array.isArray(value);
  if (OBJECT_DATA_KEYS.has(key)) return isPlainObject(value);
  if (NUMBER_DATA_KEYS.has(key)) return Number.isFinite(Number(value)) && Number(value) >= 0;
  if (key === DATA_KEYS.onboardingCompleted) return typeof value === 'boolean';
  if (key === DATA_KEYS.dailyChallengeRewardDate || key === DATA_KEYS.gpsRunRewardDate) return value == null || typeof value === 'string';
  return false;
}

export function inspectFlorivowBackup(payload) {
  if (!isPlainObject(payload)) throw new Error('This file does not contain a valid Florivow backup.');
  if (!['Florivow', LEGACY_PRODUCT_NAME].includes(payload.product)) throw new Error('This JSON file was not created by Florivow.');
  if (Number(payload.formatVersion) !== 2) throw new Error('This backup format is not supported by this version of Florivow.');
  if (!isPlainObject(payload.data)) throw new Error('The backup does not contain a readable garden data section.');

  const data = {};
  const ignoredKeys = [];
  Object.entries(payload.data).forEach(([key, value]) => {
    if (!RESTORABLE_DATA_KEYS.has(key) || !isValidBackupValue(key, value)) {
      ignoredKeys.push(key);
      return;
    }
    data[key] = value;
  });

  if (!Object.keys(data).length) throw new Error('No restorable Florivow data was found in this backup.');

  const exportedAt = new Date(payload.exportedAt || 0);
  const profile = isPlainObject(data[DATA_KEYS.profile]) ? data[DATA_KEYS.profile] : {};
  const habits = Array.isArray(data[DATA_KEYS.habits]) ? data[DATA_KEYS.habits] : [];
  const activities = Array.isArray(data[DATA_KEYS.activities]) ? data[DATA_KEYS.activities] : [];
  const plots = Array.isArray(data[DATA_KEYS.plots]) ? data[DATA_KEYS.plots] : [];
  const harvests = Array.isArray(data[DATA_KEYS.harvestHistory]) ? data[DATA_KEYS.harvestHistory] : [];
  const inventory = isPlainObject(data[DATA_KEYS.inventory]) ? data[DATA_KEYS.inventory] : {};

  return {
    data,
    ignoredKeys,
    sourceName: profile.name || payload.account?.name || 'Garden Keeper',
    sourceEmail: payload.account?.email || null,
    exportedAt: Number.isNaN(exportedAt.getTime()) ? null : exportedAt,
    summary: {
      habits: habits.length,
      activities: activities.length,
      plantedPlots: plots.filter(plot => plot?.plant).length,
      harvests: harvests.length,
      fruit: Object.values(inventory).reduce((sum, value) => sum + Math.max(0, Number(value || 0)), 0),
      petals: Math.max(0, Number(data[DATA_KEYS.coins] || 0)),
      water: Math.max(0, Number(data[DATA_KEYS.waterDrops] || 0)),
    },
  };
}

export function restoreFlorivowBackup(payload, session) {
  if (typeof window === 'undefined') throw new Error('Backup restoration is unavailable in this environment.');
  const inspection = inspectFlorivowBackup(payload);
  const scope = getSessionDataScope(session);
  const previousEntries = getScopedEntries(scope);
  const lastBackupAt = previousEntries[DATA_KEYS.lastBackupAt] || null;

  try {
    // Restoration is a replacement, not a merge. Runtime-only state is removed.
    clearScopedStorage(scope);
    Object.entries(inspection.data).forEach(([key, value]) => writeScopedStorage(scope, key, value));
    if (lastBackupAt) writeScopedStorage(scope, DATA_KEYS.lastBackupAt, lastBackupAt);
  } catch (error) {
    // Restore the original local garden if storage quota or browser restrictions interrupt the write.
    clearScopedStorage(scope);
    Object.entries(previousEntries).forEach(([key, value]) => writeScopedStorage(scope, key, value));
    throw new Error('The backup could not be restored safely. Your previous local garden was kept.', { cause: error });
  }

  return inspection;
}

export function normalizeProfilePrefs(value) {
  const source = value && typeof value === 'object' ? value : {};
  const hasValidReminderTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(String(source.reminderTime || ''));
  const reminderTime = hasValidReminderTime ? source.reminderTime : DEFAULT_PROFILE_PREFS.reminderTime;

  return {
    // Old versions displayed a reminder toggle without implementing notifications.
    // Missing reminderTime therefore indicates a legacy preference and migrates safely to off.
    reminders: hasValidReminderTime ? Boolean(source.reminders) : false,
    reminderTime,
    dailyBrief: source.dailyBrief !== false,
    eveningReflection: source.eveningReflection !== false,
    sound: source.sound !== false,
    reducedMotion: Boolean(source.reducedMotion),
    reducedTransparency: Boolean(source.reducedTransparency),
    highContrast: Boolean(source.highContrast),
    comfortableText: Boolean(source.comfortableText),
    private: source.private !== false,
  };
}

export function buildFlorivowExport(session) {
  const scope = getSessionDataScope(session);
  const storedEntries = getScopedEntries(scope);
  const safeData = Object.fromEntries(
    Object.entries(storedEntries).filter(([key]) => RESTORABLE_DATA_KEYS.has(key))
  );
  return {
    product: 'Florivow',
    exportedAt: new Date().toISOString(),
    formatVersion: 2,
    account: session ? {
      name: session.name || null,
      email: session.demo ? null : session.email || null,
      demo: Boolean(session.demo),
      accountCreatedAt: session.accountCreatedAt || session.signedInAt || null,
    } : null,
    dataScope: scope,
    data: safeData,
    securityNote: 'Only the active garden is exported. Passwords, password records, other accounts, session tokens, active timers, and in-progress GPS runs are excluded.',
  };
}

export function downloadFlorivowExport(session) {
  const payload = buildFlorivowExport(session);
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const exportedAt = payload.exportedAt;
  const date = exportedAt.slice(0, 10);
  anchor.href = url;
  anchor.download = `florivow-${session?.demo ? 'demo-' : ''}backup-${date}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);

  if (typeof window !== 'undefined' && !session?.demo) {
    const scope = getSessionDataScope(session);
    writeScopedStorage(scope, DATA_KEYS.lastBackupAt, exportedAt);
    window.dispatchEvent(new CustomEvent('florivow:backup-created', { detail: { scope, exportedAt } }));
  }

  return payload;
}

export function clearFlorivowStorage(session) {
  if (typeof window === 'undefined') return;

  clearScopedStorage(getSessionDataScope(session));
  window.localStorage.removeItem(LOCAL_SESSION_KEY);
  window.sessionStorage.removeItem(LOCAL_SESSION_KEY);
  window.localStorage.removeItem('vg-session-v1');

  // Leaving the demo must never delete the user's real account or personal garden.
  if (session?.demo) return;

  window.localStorage.removeItem(LOCAL_ACCOUNT_KEY);
  const legacyKeys = [];
  for (let index = 0; index < window.localStorage.length; index += 1) {
    const key = window.localStorage.key(index);
    if (key?.startsWith('vg-') && !key.startsWith('vg-user-data-v')) legacyKeys.push(key);
  }
  legacyKeys.forEach(key => window.localStorage.removeItem(key));
}

export function playFlorivowSound(kind = 'click') {
  if (typeof window === 'undefined') return;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;

  try {
    const context = new AudioContextClass();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const now = context.currentTime;
    const settings = kind === 'success'
      ? { frequency: 660, duration: 0.16, volume: 0.045 }
      : { frequency: 420, duration: 0.055, volume: 0.018 };

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(settings.frequency, now);
    if (kind === 'success') oscillator.frequency.exponentialRampToValueAtTime(880, now + settings.duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(settings.volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + settings.duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(now);
    oscillator.stop(now + settings.duration);
    oscillator.addEventListener('ended', () => context.close(), { once: true });
  } catch {
    // Browsers may block Web Audio in restricted contexts. The app remains usable.
  }
}

export function resizeProfileImage(file, maxDimension = 512) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type?.startsWith('image/')) {
      reject(new Error('Choose a valid image file.'));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      reject(new Error('Choose an image smaller than 5 MB.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('The image could not be read.'));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error('The selected file is not a supported image.'));
      image.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(image.naturalWidth, image.naturalHeight));
        const width = Math.max(1, Math.round(image.naturalWidth * scale));
        const height = Math.max(1, Math.round(image.naturalHeight * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d');
        if (!context) {
          reject(new Error('Image processing is unavailable in this browser.'));
          return;
        }
        context.drawImage(image, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      image.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export function getNextReminderDelay(timeValue) {
  const [hours, minutes] = String(timeValue || DEFAULT_PROFILE_PREFS.reminderTime).split(':').map(Number);
  const now = new Date();
  const next = new Date(now);
  next.setHours(Number.isFinite(hours) ? hours : 20, Number.isFinite(minutes) ? minutes : 0, 0, 0);
  if (next.getTime() <= now.getTime()) next.setDate(next.getDate() + 1);
  return Math.max(1000, next.getTime() - now.getTime());
}
