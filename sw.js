/**
 * GPS Navigator v3.0 - Service Worker
 * Handles offline caching, background sync, and map tile caching
 */

const CACHE_VERSION = 'v3.0.0';
const STATIC_CACHE = `gps-navigator-static-${CACHE_VERSION}`;
const TILE_CACHE = `gps-navigator-tiles-${CACHE_VERSION}`;
const MAX_TILE_CACHE = 500;

const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/css/main.css',
  '/css/terminal.css',
  '/css/animations.css',
  '/css/responsive.css',
  '/js/app.js',
  '/js/config.js',
  '/js/db.js',
  '/js/gps.js',
  '/js/ai/neural-network.js',
  '/js/ai/ai-trainer.js',
  '/js/ai/ai-predictor.js',
  '/js/map/map-manager.js',
  '/js/map/markers.js',
  '/js/map/tile-layers.js',
  '/js/ui/notifications.js',
  '/js/ui/boot-screen.js',
  '/js/ui/modals.js',
  '/js/utils/geocoding.js',
  '/js/utils/export.js',
  '/js/utils/share.js',
  '/js/utils/screenshot.js',
  '/js/utils/helpers.js',
  '/js/features/compass.js',
  '/js/features/trajectory.js',
  '/js/features/altitude-graph.js',
  '/js/features/background-tracking.js',
  '/assets/icons/icon-192.png',
  '/assets/icons/icon-512.png',
];

const EXTERNAL_ASSETS = [
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css',
  'https://html2canvas.hertzen.com/dist/html2canvas.min.js',
  'https://fonts.googleapis.com/css2?family=VT323&display=swap',
];

const MAP_TILE_PATTERNS = [
  /^https:\/\/[abc]\.tile\.openstreetmap\.org\//,
  /^https:\/\/[abc]\.tile\.opentopomap\.org\//,
  /^https:\/\/server\.arcgisonline\.com\//,
];

// Install: cache static assets
self.addEventListener('install', (event) => {
  console.log('[SW] Installing', CACHE_VERSION);
  event.waitUntil(
    caches.open(STATIC_CACHE).then(async (cache) => {
      // Cache local assets
      await cache.addAll(STATIC_ASSETS).catch((e) => {
        console.warn('[SW] Some static assets failed to cache:', e);
      });
      // Cache external assets individually (don't fail install if they're unavailable)
      for (const url of EXTERNAL_ASSETS) {
        try {
          await cache.add(url);
        } catch (e) {
          console.warn('[SW] Failed to cache external asset:', url, e.message);
        }
      }
    }).then(() => self.skipWaiting())
  );
});

// Activate: clean old caches
self.addEventListener('activate', (event) => {
  console.log('[SW] Activating', CACHE_VERSION);
  event.waitUntil(
    caches.keys().then(async (keys) => {
      const validCaches = [STATIC_CACHE, TILE_CACHE];
      for (const key of keys) {
        if (!validCaches.includes(key)) {
          console.log('[SW] Deleting old cache:', key);
          await caches.delete(key);
        }
      }
    }).then(() => self.clients.claim())
  );
});

// Fetch: serve from cache, fall back to network
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET requests
  if (request.method !== 'GET') return;

  // Skip chrome-extension and other non-http
  if (!url.protocol.startsWith('http')) return;

  // Map tiles: cache with limit
  if (MAP_TILE_PATTERNS.some((p) => p.test(request.url))) {
    event.respondWith(handleTileRequest(request));
    return;
  }

  // Nominatim geocoding: network first, no cache (privacy + freshness)
  if (url.hostname === 'nominatim.openstreetmap.org') {
    event.respondWith(fetch(request).catch(() => new Response('', { status: 503 })));
    return;
  }

  // Static assets: cache first
  event.respondWith(handleStaticRequest(request));
});

async function handleStaticRequest(request) {
  const cached = await caches.match(request);
  if (cached) return cached;

  try {
    const response = await fetch(request);
    if (response.ok && response.type !== 'opaque') {
      const cache = await caches.open(STATIC_CACHE);
      cache.put(request, response.clone());
    }
    return response;
  } catch (e) {
    // Offline fallback
    const fallback = await caches.match('/index.html');
    return fallback || new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain' } });
  }
}

async function handleTileRequest(request) {
  const cached = await caches.match(request);
  if (cached) return cached;

  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(TILE_CACHE);
      // Enforce tile cache limit
      await enforceCacheLimit(cache, MAX_TILE_CACHE);
      cache.put(request, response.clone());
    }
    return response;
  } catch (e) {
    return new Response('', { status: 503 });
  }
}

async function enforceCacheLimit(cache, maxEntries) {
  const keys = await cache.keys();
  if (keys.length >= maxEntries) {
    // Delete oldest entries (FIFO)
    const toDelete = keys.slice(0, keys.length - maxEntries + 1);
    await Promise.all(toDelete.map((k) => cache.delete(k)));
  }
}

// Message handling (for background tracking)
self.addEventListener('message', (event) => {
  const { type } = event.data || {};

  if (type === 'START_BACKGROUND_TRACKING') {
    console.log('[SW] Background tracking requested (limited in SW context)');
    // Note: Full background geolocation requires a native app wrapper
    // We acknowledge the request and the app handles it via watchPosition
    event.source?.postMessage({ type: 'BACKGROUND_TRACKING_ACK', supported: false });
  }

  if (type === 'STOP_BACKGROUND_TRACKING') {
    console.log('[SW] Background tracking stopped');
  }

  if (type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// Push notifications (future)
self.addEventListener('push', (event) => {
  const data = event.data?.json() || {};
  event.waitUntil(
    self.registration.showNotification(data.title || 'GPS Navigator', {
      body: data.body || 'Update available',
      icon: '/assets/icons/icon-192.png',
      badge: '/assets/icons/icon-192.png',
    })
  );
});
