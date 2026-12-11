const CACHE = 'az104-master-v2';
const CORE = ['/', '/manifest.webmanifest', '/az104-icon.svg', '/az104-hero.svg'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(CORE)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))));
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).then((response) => {
      if (response.ok) event.waitUntil(caches.open(CACHE).then((cache) => cache.put('/', response.clone())));
      return response;
    }).catch(async () => (await caches.match('/')) ?? Response.error()));
    return;
  }
  event.respondWith(fetch(event.request).then((response) => {
    if (response.ok && response.type === 'basic') {
      event.waitUntil(caches.open(CACHE).then((cache) => cache.put(event.request, response.clone())));
    }
    return response;
  }).catch(async () => (await caches.match(event.request)) ?? Response.error()));
});
