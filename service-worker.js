const CACHE_NAME = "limiar-shell-v12";
const SHELL_URLS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icons/icon.svg",
  "./icons/icon-180.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./styles.css",
  "./responsive.css",
  "./pwa.css",
  "./mobile-app.css?v=20261209-mobile-v4",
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

  // Never cache authentication, database, API or private user/character routes.
  if (/\/(?:__|api|firebase|firestore|auth)(?:\/|$)|\/(?:users?|characters?)\//i.test(url.pathname)) return;

  if (request.mode === "navigate") {
    const refreshPage = caches.open(CACHE_NAME)
      .then(cache => fetch(request).then(response => cacheResponse(cache, "./index.html", response)));
    event.waitUntil(refreshPage.then(() => {}).catch(() => {}));
    event.respondWith((async () => {
      const cachedPage = await caches.match("./index.html");
      if (cachedPage) return cachedPage;
      try {
        return await refreshPage;
      } catch (_) {
        return new Response(
          "Você está sem conexão. Conecte-se à internet para acessar o Limiar Assimilação.",
          { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } }
        );
      }
    })());
    return;
  }

  // Static same-origin files: cached content is returned immediately while a
  // background request refreshes the copy for the next visit.
  if (/\.(css|js|svg|png|webp|jpg|jpeg|woff2?)$/i.test(url.pathname)) {
    const refreshAsset = caches.open(CACHE_NAME)
      .then(cache => fetch(request).then(response => cacheResponse(cache, request, response)));
    event.waitUntil(refreshAsset.then(() => {}).catch(() => {}));
    event.respondWith((async () => {
      const cachedAsset = await caches.match(request);
      if (cachedAsset) return cachedAsset;
      try {
        return await refreshAsset;
      } catch (_) {
        return Response.error();
      }
    })());
  }
});
