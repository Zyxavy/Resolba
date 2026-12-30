/**
 * Resolba versioned app-shell service worker (ADR 012, offline-protocol.md, data-governance.md).
 *
 * Security & privacy invariants:
 * - Cache ONLY the versioned static shell and static assets (same-origin GET).
 * - NEVER cache /api/, private responses, public cases, exports, media, or staff routes
 *   so withdrawals and revocations take effect immediately.
 * - NEVER force clients.claim()/skipWaiting() during an active upload or transfer;
 *   updates activate cleanly when the user reloads or closes old tabs.
 */

const SHELL_CACHE = 'resolba-shell-v1';
const SHELL_URLS = ['/', '/index.html', '/manifest.webmanifest', '/icon.svg'];

const NEVER_CACHE_PREFIXES = ['/api/', '/staff', '/cases', '/data', '/track', '/receipt', '/media'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => cache.addAll(SHELL_URLS)),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('resolba-shell-') && key !== SHELL_CACHE)
            .map((key) => caches.delete(key)),
        ),
      ),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'CLEAR_SHELL_CACHE') {
    event.waitUntil(caches.delete(SHELL_CACHE));
  }
});

function isStaticAsset(url) {
  return (
    url.pathname === '/' ||
    url.pathname === '/index.html' ||
    url.pathname === '/manifest.webmanifest' ||
    url.pathname === '/icon.svg' ||
    url.pathname.startsWith('/assets/')
  );
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never intercept or cache API calls, private views, public cases, media, or staff routes.
  if (NEVER_CACHE_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))) {
    return;
  }

  // Navigation requests fall back to cached app shell when offline without caching private URLs.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() => caches.match('/index.html')),
    );
    return;
  }

  if (!isStaticAsset(url)) return;

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (!response || response.status !== 200 || response.type !== 'basic') {
          return response;
        }
        const cacheControl = response.headers.get('Cache-Control') || '';
        if (cacheControl.toLowerCase().includes('no-store')) {
          return response;
        }
        const clone = response.clone();
        caches.open(SHELL_CACHE).then((cache) => cache.put(request, clone));
        return response;
      });
    }),
  );
});
