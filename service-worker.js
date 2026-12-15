// Basit service worker - PWA kurulabilirliği için gerekli
const CACHE_NAME = "lingosphere-v1";

self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  // Sadece GET isteklerini ele al, Supabase gibi harici istekleri karıştırma
  if (event.request.method !== "GET") return;
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});
