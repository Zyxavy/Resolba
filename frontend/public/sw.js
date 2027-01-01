// The production build prepends the cache name and hashed entry assets.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(shell.cache)
      .then((cache) =>
        cache.addAll(shell.paths.map((path) => new Request(path, { cache: 'reload' }))),
      ),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('resolba-shell-') && key !== shell.cache)
            .map((key) => caches.delete(key)),
        ),
      ),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.mode === 'navigate' && ['/', '/index.html'].includes(url.pathname)) {
    event.respondWith(
      fetch(request).catch(async () => {
        const cache = await caches.open(shell.cache);
        return (await cache.match('/index.html')) ?? Response.error();
      }),
    );
  } else if (!url.search && shell.paths.includes(url.pathname)) {
    // Use the same path-only request as install. Module requests can vary by Origin.
    event.respondWith(
      caches
        .open(shell.cache)
        .then(async (cache) => (await cache.match(url.pathname)) ?? fetch(request)),
    );
  }
});
