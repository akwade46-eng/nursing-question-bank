
const CACHE_NAME = "nursing-question-bank-v3";

self.addEventListener("install", event => {
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key =>
            key.startsWith("nursing-question-bank-") &&
            key !== CACHE_NAME
          )
          .map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) return;

  // PDF files: fetch directly without returning cached HTML.
  if (url.pathname.toLowerCase().endsWith(".pdf")) {
    event.respondWith(fetch(request));
    return;
  }

  // Website pages: network first, cache as offline fallback.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).then(response => {
        if (response.ok) {
          const copy = response.clone();
          event.waitUntil(
            caches.open(CACHE_NAME).then(cache =>
              cache.put(request, copy)
            )
          );
        }
        return response;
      }).catch(() => caches.match(request))
    );
    return;
  }

  // Other files.
  event.respondWith(
    caches.match(request).then(cached =>
      cached || fetch(request)
    )
  );
});
