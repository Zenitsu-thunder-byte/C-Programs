const UPDATE_EVENT = 'florivow:pwa-update-ready';
const OFFLINE_READY_EVENT = 'florivow:pwa-offline-ready';


async function clearDevelopmentServiceWorkers() {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  try {
    const registrations = await navigator.serviceWorker.getRegistrations();
    const hadController = Boolean(navigator.serviceWorker.controller);
    await Promise.all(registrations.map(registration => registration.unregister()));
    if ('caches' in window) {
      const keys = await window.caches.keys();
      await Promise.all(keys.filter(key => key.startsWith('florivow-')).map(key => window.caches.delete(key)));
    }
    if (hadController && registrations.length) window.location.reload();
  } catch {
    // Development must stay usable even when browser storage is unavailable.
  }
}

function dispatch(name, detail = {}) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(name, { detail }));
}

export function isFlorivowInstalled() {
  if (typeof window === 'undefined') return false;
  return Boolean(
    window.matchMedia?.('(display-mode: standalone)').matches
    || window.navigator?.standalone === true
  );
}

function rememberWaitingWorker(registration) {
  if (!registration?.waiting) return;
  window.__florivowWaitingWorker = registration.waiting;
  dispatch(UPDATE_EVENT, { registration });
}

function watchInstallingWorker(registration) {
  const worker = registration?.installing;
  if (!worker) return;
  worker.addEventListener('statechange', () => {
    if (worker.state !== 'installed') return;
    if (navigator.serviceWorker.controller) rememberWaitingWorker(registration);
    else dispatch(OFFLINE_READY_EVENT, { registration });
  });
}

export async function activateFlorivowUpdate() {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return false;
  const registration = window.__florivowServiceWorkerRegistration
    || await navigator.serviceWorker.getRegistration('/');
  const waiting = registration?.waiting || window.__florivowWaitingWorker;
  if (!waiting) {
    await registration?.update?.();
    return false;
  }
  window.__florivowReloadForUpdate = true;
  waiting.postMessage({ type: 'SKIP_WAITING' });
  return true;
}

export function registerFlorivowServiceWorker() {
  if (typeof window === 'undefined') return;

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    window.__florivowInstallPrompt = event;
    dispatch('florivow:install-available');
  });

  window.addEventListener('appinstalled', () => {
    window.__florivowInstallPrompt = null;
    dispatch('florivow:installed');
  });

  if (!('serviceWorker' in navigator)) return;
  if (!import.meta.env.PROD) {
    window.addEventListener('load', () => { clearDevelopmentServiceWorkers(); }, { once: true });
    return;
  }

  let updateReloadStarted = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    dispatch('florivow:pwa-controller-changed');
    if (!window.__florivowReloadForUpdate || updateReloadStarted) return;
    updateReloadStarted = true;
    window.location.reload();
  });

  window.addEventListener('load', async () => {
    try {
      const registration = await navigator.serviceWorker.register(`/sw.js?v=${encodeURIComponent(__APP_VERSION__)}`, { scope: '/', updateViaCache: 'none' });
      window.__florivowServiceWorkerRegistration = registration;
      rememberWaitingWorker(registration);
      watchInstallingWorker(registration);
      registration.addEventListener('updatefound', () => watchInstallingWorker(registration));

      const ready = await navigator.serviceWorker.ready;
      window.__florivowServiceWorkerRegistration = ready;
      dispatch(OFFLINE_READY_EVENT, { registration: ready });
      ready.update().catch(() => {});
    } catch (error) {
      console.warn('Florivow offline support could not be registered.', error);
      dispatch('florivow:pwa-error', { message: error?.message || 'Service worker registration failed.' });
    }
  }, { once: true });
}
