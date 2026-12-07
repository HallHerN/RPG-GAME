const CACHE_NAME = "limiar-shell-v3";
const SHELL_URLS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icons/icon.svg",
  "./styles.css",
  "./responsive.css",
  "./pwa.css",
  "./mobile-app.css?v=20261207-preload",
  "./app.js",
  "./pwa.js",
  "./firebase-db.js",
  "./data-defaults.js",
  "./mutacoes-data.js"
];

async function cacheResponse(cache, request, response) {
  if (response && response.ok && response.type !== "opaque") {
    await cache.put(request, response.clone());
  }
  return response;
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(SHELL_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key.startsWith("limiar-shell-") && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  // Never cache authentication, database, API, private character or user data.
  if (/\/(?:__|api|firebase|firestore|auth)(?:\/|$)|\/(?:users?|characters?)\//i.test(url.pathname)) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cachedPage = await cache.match("./index.html");
      const refresh = fetch(request).then(response => cacheResponse(cache, "./index.html", response));

      if (cachedPage) {
        event.waitUntil(refresh.catch(() => {}));
        return cachedPage;
      }

      try {
        return await refresh;
      } catch (_) {
        return new Response(
          "Você está sem conexão. Conecte-se à internet para acessar o Limiar Assimilação.",
          { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } }
        );
      }
    })());
    return;
  }

  // Static same-origin files: serve cached content immediately and refresh it in
  // the background. The next visit receives the latest successfully downloaded file.
  if (/\.(css|js|svg|png|webp|jpg|jpeg|woff2?)$/i.test(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cachedAsset = await cache.match(request);
      const refresh = fetch(request).then(response => cacheResponse(cache, request, response));

      if (cachedAsset) {
        event.waitUntil(refresh.catch(() => {}));
        return cachedAsset;
      }

      try {
        return await refresh;
      } catch (_) {
        return (await cache.match(request)) || Response.error();
      }
    })());
  }
});
