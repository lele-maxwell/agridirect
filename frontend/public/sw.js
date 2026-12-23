// AgriDirect service worker. Small on purpose (see docs/features/pwa-install-and-offline.md).
//
// 1. The app files are saved when the worker installs, so the app opens with no network.
// 2. Public listing and seller answers: network first, the last copy when the network fails.
// 3. Listing photos: saved as they are seen (cache first, the newest 100 kept).
// 4. Never touched: anything with an Authorization header (signed in), sign-in pages, and every
//    request that is not a plain GET.
//
// `scripts/inject-sw.mjs` fills in VERSION and FILES after each web export.

const VERSION = '__VERSION__';
const FILES = [];

const SHELL = `agridirect-shell-${VERSION}`;
const DATA = 'agridirect-data-v1';
const PHOTOS = 'agridirect-photos-v1';
const MAX_PHOTOS = 100;
const NETWORK_WAIT_MS = 4000; // on a slow network, show the saved copy after this long

const PUBLIC_API = /^\/api\/v1\/(listings|sellers)(\/|$)/;
const isPhoto = (url) => url.pathname.includes('/listing-photos/') || url.pathname.startsWith('/media/');
const isAppFile = (url) =>
  url.origin === self.location.origin &&
  (url.pathname.startsWith('/_expo/static/') ||
    url.pathname.startsWith('/assets/') ||
    url.pathname.startsWith('/icons/') ||
    url.pathname === '/manifest.json');

self.addEventListener('install', (event) => {
  // A new version waits until the person taps "Update" (the page sends SKIP_WAITING).
  event.waitUntil(caches.open(SHELL).then((cache) => cache.addAll(FILES)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name.startsWith('agridirect-shell-') && name !== SHELL) await caches.delete(name);
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('Authorization')) return;
  const url = new URL(request.url);
  if (url.origin === self.location.origin && url.pathname.startsWith('/auth/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, SHELL, '/index.html'));
  } else if (isAppFile(url)) {
    event.respondWith(cacheFirst(request, SHELL));
  } else if (PUBLIC_API.test(url.pathname)) {
    event.respondWith(networkFirst(request, DATA));
  } else if (isPhoto(url)) {
    event.respondWith(cacheFirst(request, PHOTOS, MAX_PHOTOS));
  }
});

async function cacheFirst(request, cacheName, keep) {
  const cache = await caches.open(cacheName);
  const saved = await cache.match(request);
  if (saved) return saved;
  const response = await fetch(request);
  if (response.ok || response.type === 'opaque') {
    await cache.put(request, response.clone());
    if (keep) await trim(cache, keep);
  }
  return response;
}

// Network first; after NETWORK_WAIT_MS or on failure, the saved copy (or `fallbackPath`).
async function networkFirst(request, cacheName, fallbackPath) {
  const cache = await caches.open(cacheName);
  const fromNetwork = fetch(request).then(async (response) => {
    if (response.ok) await cache.put(fallbackPath ? fallbackPath : request, response.clone());
    return response;
  });
  const saved = () => cache.match(fallbackPath ? fallbackPath : request);
  try {
    return await Promise.race([
      fromNetwork,
      new Promise((_, reject) => setTimeout(() => reject(new Error('slow')), NETWORK_WAIT_MS)),
    ]);
  } catch {
    const copy = await saved();
    if (copy) return copy;
    return fromNetwork; // nothing saved: wait for the network after all
  }
}

async function trim(cache, keep) {
  const keys = await cache.keys();
  for (const key of keys.slice(0, Math.max(0, keys.length - keep))) await cache.delete(key);
}
