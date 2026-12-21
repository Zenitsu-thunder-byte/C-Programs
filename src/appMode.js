export const APP_SURFACE_MODES = Object.freeze({
  AUTO: 'auto',
  WEB: 'web',
  APP: 'app',
});

export const APP_INTRO_STORAGE_KEY = 'florivow:app-intro-seen-v1';

function normalizeConfiguredMode(value) {
  const mode = String(value || '').trim().toLowerCase();
  if (mode === 'native' || mode === 'app') return APP_SURFACE_MODES.APP;
  if (mode === 'web' || mode === 'site' || mode === 'marketing') return APP_SURFACE_MODES.WEB;
  return APP_SURFACE_MODES.AUTO;
}

export function isNativeRuntime() {
  if (typeof window === 'undefined') return false;
  try {
    if (window.Capacitor?.isNativePlatform?.()) return true;
    const platform = window.Capacitor?.getPlatform?.();
    return platform === 'android' || platform === 'ios';
  } catch {
    return false;
  }
}

export function isInstalledWebApp() {
  if (typeof window === 'undefined') return false;
  return Boolean(
    window.matchMedia?.('(display-mode: standalone)').matches
    || window.matchMedia?.('(display-mode: fullscreen)').matches
    || window.navigator?.standalone === true
  );
}

function getPreviewOverride() {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  if (params.get('app') === '1' || params.get('surface') === 'app') return APP_SURFACE_MODES.APP;
  if (params.get('site') === '1' || params.get('surface') === 'web') return APP_SURFACE_MODES.WEB;
  return null;
}

export function resolveFlorivowSurface() {
  const preview = getPreviewOverride();
  if (preview) return preview;

  const configured = normalizeConfiguredMode(import.meta.env.VITE_APP_MODE);
  if (configured !== APP_SURFACE_MODES.AUTO) return configured;

  return isNativeRuntime() || isInstalledWebApp()
    ? APP_SURFACE_MODES.APP
    : APP_SURFACE_MODES.WEB;
}

export function readAppIntroSeen() {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(APP_INTRO_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function markAppIntroSeen() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(APP_INTRO_STORAGE_KEY, '1');
  } catch {
    // Private browsing/storage restrictions should never block app entry.
  }
}

export function resetAppIntroSeen() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(APP_INTRO_STORAGE_KEY);
  } catch {
    // Best effort only.
  }
}
