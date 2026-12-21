export const GROWTH_VIDEO_SOURCES = Object.freeze({
  desktop: '/florivow-growth-story-desktop.mp4',
  mobile: '/florivow-growth-story-mobile.mp4',
});

const POSTER_ONLY_CONNECTIONS = new Set(['slow-2g', '2g']);

export function selectGrowthVideoPolicy({
  viewportWidth,
  saveData = false,
  effectiveType = '',
  deviceMemory = 0,
  hardwareConcurrency = 0,
} = {}) {
  const width = Number.isFinite(viewportWidth) ? viewportWidth : 1440;
  const memory = Number.isFinite(deviceMemory) ? deviceMemory : 0;
  const connectionType = String(effectiveType || '').toLowerCase();
  const cores = Number.isFinite(hardwareConcurrency) ? hardwareConcurrency : 0;

  if (saveData || POSTER_ONLY_CONNECTIONS.has(connectionType) || (memory > 0 && memory <= 2)) {
    return {
      mode: 'poster',
      source: '',
      preload: 'none',
      reason: saveData ? 'save-data' : POSTER_ONLY_CONNECTIONS.has(connectionType) ? 'slow-network' : 'low-memory',
    };
  }

  const useMobileFilm = width <= 1180 || connectionType === '3g' || (memory > 0 && memory <= 4) || (cores > 0 && cores <= 4);

  return {
    mode: useMobileFilm ? 'mobile' : 'desktop',
    source: useMobileFilm ? GROWTH_VIDEO_SOURCES.mobile : GROWTH_VIDEO_SOURCES.desktop,
    preload: 'metadata',
    reason: useMobileFilm ? 'adaptive-mobile' : 'full-desktop',
  };
}

export function getBrowserGrowthVideoPolicy() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return selectGrowthVideoPolicy();
  }

  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;

  return selectGrowthVideoPolicy({
    viewportWidth: window.innerWidth,
    saveData: Boolean(connection?.saveData),
    effectiveType: connection?.effectiveType || '',
    deviceMemory: Number(navigator.deviceMemory) || 0,
    hardwareConcurrency: Number(navigator.hardwareConcurrency) || 0,
  });
}
