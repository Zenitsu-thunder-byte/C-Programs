const CACHE_VERSION = new URL(self.location.href).searchParams.get('v') || 'unversioned';
const SHELL_CACHE = `florivow-shell-${CACHE_VERSION}`;
const RUNTIME_CACHE = `florivow-runtime-${CACHE_VERSION}`;
const FONT_CACHE = `florivow-fonts-${CACHE_VERSION}`;
const APP_SHELL = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
  '/growth-story-poster.webp',
  '/growth-reveal-garden.jpg',
  '/auth-garden-gate-clean.webp'
];
const CACHE_PREFIX = 'florivow-';
const NAVIGATION_TIMEOUT_MS = 4500;
const MAX_RUNTIME_ENTRIES = 90;
const MAX_FONT_ENTRIES = 16;

async function trimCache(cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length <= maxEntries) return;
  await Promise.all(keys.slice(0, keys.length - maxEntries).map(key => cache.delete(key)));
}

async function discoverBuiltAssets() {
  try {
    const response = await fetch('/index.html', { cache: 'no-cache' });
    if (!response.ok) return [];
    const text = await response.clone().text();
    const paths = [...text.matchAll(/(?:src|href)=["'](\/assets\/[^"']+)["']/g)].map(match => match[1]);
    const cache = await caches.open(SHELL_CACHE);
    await cache.put('/index.html', response);
    return [...new Set(paths)];
  } catch {
    return [];
  }
}

async function installShell() {
  const cache = await caches.open(SHELL_CACHE);
  await cache.addAll(APP_SHELL);
  const builtAssets = await discoverBuiltAssets();
  await Promise.allSettled(builtAssets.map(asset => cache.add(asset)));
}

self.addEventListener('install', event => {
  event.waitUntil(installShell());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key.startsWith(CACHE_PREFIX) && ![SHELL_CACHE, RUNTIME_CACHE, FONT_CACHE].includes(key))
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
  if (event.data?.type === 'CLEAR_RUNTIME_CACHES') {
    event.waitUntil(Promise.all([caches.delete(RUNTIME_CACHE), caches.delete(FONT_CACHE)]));
  }
});

function withTimeout(promise, timeoutMs) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('network-timeout')), timeoutMs)),
  ]);
}

async function navigationResponse(request) {
  try {
    const response = await withTimeout(fetch(request), NAVIGATION_TIMEOUT_MS);
    if (response?.ok) {
      const cache = await caches.open(SHELL_CACHE);
      cache.put('/index.html', response.clone());
    }
    return response;
  } catch {
    return (await caches.match(request, { ignoreSearch: true }))
      || (await caches.match('/index.html'))
      || (await caches.match('/'));
  }
}

async function cacheFirst(request, cacheName = RUNTIME_CACHE, maxEntries = MAX_RUNTIME_ENTRIES) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response?.ok || response?.type === 'opaque') {
    const cache = await caches.open(cacheName);
    cache.put(request, response.clone());
    trimCache(cacheName, maxEntries);
  }
  return response;
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(RUNTIME_CACHE);
  const cached = await cache.match(request);
  const networkPromise = fetch(request).then(response => {
    if (response?.ok) {
      cache.put(request, response.clone());
      trimCache(RUNTIME_CACHE, MAX_RUNTIME_ENTRIES);
    }
    return response;
  }).catch(() => null);
  if (cached) return cached;
  return (await networkPromise) || Response.error();
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  const sameOrigin = url.origin === self.location.origin;

  if (sameOrigin && url.pathname.startsWith('/api/')) return;
  if (sameOrigin && /\.(mp4|webm)$/i.test(url.pathname)) return;

  if (request.mode === 'navigate') {
    event.respondWith(navigationResponse(request));
    return;
  }

  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(cacheFirst(request, FONT_CACHE, MAX_FONT_ENTRIES));
    return;
  }

  if (!sameOrigin) return;

  if (/\/assets\/.+\.(?:js|css)$/i.test(url.pathname)) {
    event.respondWith(cacheFirst(request, SHELL_CACHE, MAX_RUNTIME_ENTRIES));
    return;
  }

  if (/\.(?:png|jpe?g|webp|svg|gif|ico|woff2?)$/i.test(url.pathname)) {
    event.respondWith(staleWhileRevalidate(request));
    return;
  }

  event.respondWith(staleWhileRevalidate(request));
});
